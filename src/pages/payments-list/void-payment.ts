import { logAudit } from "@/entities/audit-entry";
import { type Cost, updateCost } from "@/entities/cost";
import { type Payment, updatePayment } from "@/entities/payment";
import {
	type PaymentBillable,
	createPaymentBillable,
} from "@/entities/payment-billable";
import { type PaymentCost, createPaymentCost } from "@/entities/payment-cost";
import {
	type TicketBillable,
	updateTicketBillable,
} from "@/entities/ticket-billable";
import { feeOwing, roundHalfEven } from "@/shared/lib/ticket-money";

export interface VoidInput {
	payment: Payment;
	reason: string;
	userId: string;
	today: string;
	payments: Payment[];
	paymentBillables: PaymentBillable[];
	paymentCosts: PaymentCost[];
	fees: TicketBillable[];
	costs: Cost[];
	/** Label of a fee or cost line for the list of blocking lines. */
	lineLabel: (id: string) => string;
}

/** Void a general receipt (BR-PAY-07, BR-PAY-08). Returns the labels of the lines that block it (part of the
 *  allocation was refunded since), or nothing when the receipt was voided. */
export function voidPayment(i: VoidInput): string[] | undefined {
	const { payment: p } = i;
	const own = new Map<string, number>();
	for (const r of i.paymentBillables)
		if (r.fkPaymentID === p.id)
			own.set(r.fkBillableID, (own.get(r.fkBillableID) ?? 0) + r.AmountPaid);
	for (const r of i.paymentCosts)
		if (r.fkPaymentID === p.id)
			own.set(r.fkCostID, (own.get(r.fkCostID) ?? 0) + r.AmountPaid);

	// What the general account still holds on each line, from the payments that are not voided.
	const live = new Set(
		i.payments
			.filter(
				(x) =>
					!x.ynVoid &&
					(x.RecordType === "general-receipt" ||
						x.RecordType === "refund" ||
						x.RecordType === "nsf-reversal"),
			)
			.map((x) => x.id),
	);
	const held = new Map<string, number>();
	const add = (id: string, payId: string, amount: number) => {
		if (live.has(payId)) held.set(id, (held.get(id) ?? 0) + amount);
	};
	for (const r of i.paymentBillables)
		add(r.fkBillableID, r.fkPaymentID, r.AmountPaid);
	for (const r of i.paymentCosts) add(r.fkCostID, r.fkPaymentID, r.AmountPaid);

	const blocking = [...own.entries()]
		.filter(([id, net]) => net > 0 && (held.get(id) ?? 0) - net < -0.004)
		.map(([id]) => i.lineLabel(id));
	if (blocking.length) return blocking;

	updatePayment(p.id, {
		ynVoid: true,
		VoidReason: i.reason,
		VoidDate: i.today,
		fkVoidUserID: i.userId,
	});
	let order = 0;
	for (const [id, net] of own) {
		if (Math.abs(net) < 0.004) continue;
		const fee = i.fees.find((f) => f.id === id);
		const cost = fee ? undefined : i.costs.find((c) => c.id === id);
		const owing = fee ? feeOwing(fee) : (cost?.Balance ?? 0);
		const record = {
			fkPaymentID: p.id,
			PreviousBalance: owing,
			PaymentOrder: ++order,
			AmountPaid: -net,
			NewBalance: roundHalfEven(owing + net),
		};
		if (fee) {
			createPaymentBillable({ ...record, fkBillableID: id });
			updateTicketBillable(id, {
				TotalPaid: roundHalfEven(fee.TotalPaid - net),
			});
		} else if (cost) {
			createPaymentCost({ ...record, fkCostID: id });
			updateCost(id, { Balance: roundHalfEven(cost.Balance + net) });
		}
	}
	logAudit({
		entity: "Payment",
		recordId: p.id,
		action: "Voided",
		reason: i.reason,
		userId: i.userId,
	});
	return undefined;
}
