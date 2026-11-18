import { logAudit } from "@/entities/audit-entry";
import {
	allClientTrustTransactions,
	type ClientTrustTransaction,
	createClientTrustTransaction,
} from "@/entities/client-trust-transaction";
import {
	allClientTrustTransactionTickets,
	createClientTrustTransactionTickets,
} from "@/entities/client-trust-transaction-tickets";
import type { ClientTrustTransactionStatus } from "@/entities/client-trust-transaction-status";
import { type Cost, updateCost } from "@/entities/cost";
import { allDepositTrusts } from "@/entities/deposit-trust";
import { createPayment, type Payment, updatePayment } from "@/entities/payment";
import {
	type PaymentBillable,
	createPaymentBillable,
} from "@/entities/payment-billable";
import { type PaymentCost, createPaymentCost } from "@/entities/payment-cost";
import { createPaymentTickets } from "@/entities/payment-tickets";
import type { PaymentType } from "@/entities/payment-type";
import { createSnapShot } from "@/entities/snap-shot";
import {
	type TicketBillable,
	updateTicketBillable,
} from "@/entities/ticket-billable";
import { formatMoney, localDate } from "@/shared/lib/format";
import { MESSAGE_PARTS, type MessageCode, msg } from "@/shared/lib/messages";
import { roundHalfEven } from "@/shared/lib/ticket-money";
import {
	effectiveAmounts,
	receiptState,
	shortfallTickets,
	trustBalances,
} from "@/shared/lib/trust-balance";

export interface ReturnedRow {
	id: string;
	source: "General" | "Trust";
	accountId: string;
	depositDate: string;
	depositNumber: number;
	client: string;
	pot: string;
	typeLabel: string;
	amount: number;
	returned: boolean;
	payment?: Payment;
	entry?: ClientTrustTransaction;
}

export interface ReturnedOutcome {
	id: string;
	label: string;
	source: ReturnedRow["source"];
	ok: boolean;
	text: string;
}

export interface ProcessInput {
	rows: ReturnedRow[];
	reason: string;
	dateReturned: string;
	userId: string;
	payments: Payment[];
	paymentBillables: PaymentBillable[];
	paymentCosts: PaymentCost[];
	fees: TicketBillable[];
	costs: Cost[];
	types: PaymentType[];
	entries: ClientTrustTransaction[];
	entryTickets: {
		fkClientTrustTransactionID: string;
		fkTicketID: string;
		Amount: number;
	}[];
	statuses: ClientTrustTransactionStatus[];
	daysChequeClears: number;
}

function parts(code: MessageCode, values: string[]): string {
	let k = 0;
	return (MESSAGE_PARTS[code] ?? [])
		.map((p) => (p === null ? (values[k++] ?? "") : p))
		.join(" ")
		.replace(/\s+([.,)])/g, "$1");
}

const now = () => {
	const d = new Date();
	const pad = (n: number) => String(n).padStart(2, "0");
	return {
		stamp: `${localDate(d)}T${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`,
		time: `${pad(d.getHours())}:${pad(d.getMinutes())}`,
	};
};

/** Record the selected deposit lines as returned (REQ-PAY-06, REQ-TRU-10, BR-PAY-10, BR-PAY-11): each line on its own,
 *  a line that cannot be processed is skipped with its message and the others go on. */
export function processReturned(i: ProcessInput): ReturnedOutcome[] {
	const out: ReturnedOutcome[] = [];
	for (const row of i.rows) {
		const label = `${row.client} ${formatMoney(row.amount)}`;
		const skip = (text: string) =>
			out.push({ id: row.id, label, source: row.source, ok: false, text });
		const done = (text: string) =>
			out.push({ id: row.id, label, source: row.source, ok: true, text });

		if (row.source === "General" && row.payment) {
			const p = i.payments.find((x) => x.id === row.payment?.id) ?? row.payment;
			const code = i.types.find((t) => t.id === p.fkPaymentTypeID)?.SystemCode;
			if (
				!(code === "cheque" || code === "credit_card" || code === "debit") ||
				!p.fkDepositID
			) {
				skip(msg("MSG_GLOBAL_E21"));
				continue;
			}
			if (p.ynVoid) {
				skip(msg("MSG_PAY_E17"));
				continue;
			}
			if (p.ynNSF) {
				skip(parts("MSG_PAY_E07", [formatMoney(p.Amount), row.client]));
				continue;
			}
			// Held on each line by the payments that count (BR-PAY-08): the reversal never goes below zero.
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
			const add = (line: string, pay: string, v: number) => {
				if (live.has(pay)) held.set(line, (held.get(line) ?? 0) + v);
			};
			for (const r of i.paymentBillables)
				add(r.fkBillableID, r.fkPaymentID, r.AmountPaid);
			for (const r of i.paymentCosts)
				add(r.fkCostID, r.fkPaymentID, r.AmountPaid);
			const own: {
				id: string;
				kind: "fee" | "cost";
				order: number;
				net: number;
			}[] = [];
			for (const r of i.paymentBillables)
				if (r.fkPaymentID === p.id && r.AmountPaid > 0)
					own.push({
						id: r.fkBillableID,
						kind: "fee",
						order: r.PaymentOrder,
						net: r.AmountPaid,
					});
			for (const r of i.paymentCosts)
				if (r.fkPaymentID === p.id && r.AmountPaid > 0)
					own.push({
						id: r.fkCostID,
						kind: "cost",
						order: r.PaymentOrder,
						net: r.AmountPaid,
					});
			own.sort((a, b) => a.order - b.order);

			const when = now();
			let unrecovered = 0;
			const reversals = own.map((o) => {
				const back = roundHalfEven(
					Math.max(0, Math.min(o.net, held.get(o.id) ?? 0)),
				);
				unrecovered = roundHalfEven(unrecovered + o.net - back);
				return { ...o, back };
			});
			updatePayment(p.id, {
				ynNSF: true,
				NSFReason: i.reason,
				DateBounced: i.dateReturned,
			});
			const snap = createSnapShot({
				fkTicketID: p.fkTicketID,
				FileName: p.ReceiptNumber ?? 0,
				FileNameFull: `receipt-bounced-${p.ReceiptNumber ?? p.id}.pdf`,
				ReportName: "Bounced Receipt",
				ReportCode: "receipt-bounced-general",
				DateCreated: localDate(),
				TimeCreated: when.time,
				ynIsPDF: true,
				ynArchived: false,
				fkUserID: i.userId,
				ynDeleted: false,
			});
			const reversal = createPayment({
				RecordType: "nsf-reversal",
				fkTicketID: p.fkTicketID,
				fkClientID: p.fkClientID,
				Date: localDate(),
				DateTimeStamp: when.stamp,
				Amount: -p.Amount,
				fkPaymentTypeID: p.fkPaymentTypeID,
				fkOfficeReceivingPaymentID: p.fkOfficeReceivingPaymentID,
				fkBankAccountID: p.fkBankAccountID,
				fkOriginalPaymentID: p.id,
				UnrecoveredAmount: unrecovered > 0 ? unrecovered : undefined,
				fkSnapshotID: snap.id,
				ynVoid: false,
				ynNSF: false,
				fkUserID: i.userId,
			});
			createPaymentTickets({
				fkPaymentID: reversal.id,
				fkTicketID: p.fkTicketID,
			});
			reversals.forEach((r, index) => {
				if (r.back <= 0) return;
				const fee =
					r.kind === "fee" ? i.fees.find((f) => f.id === r.id) : undefined;
				const cost =
					r.kind === "cost" ? i.costs.find((c) => c.id === r.id) : undefined;
				const record = {
					fkPaymentID: reversal.id,
					PreviousBalance: 0,
					PaymentOrder: index + 1,
					AmountPaid: -r.back,
					NewBalance: r.back,
				};
				if (fee) {
					createPaymentBillable({ ...record, fkBillableID: r.id });
					updateTicketBillable(r.id, {
						TotalPaid: roundHalfEven(fee.TotalPaid - r.back),
					});
				} else if (cost) {
					createPaymentCost({ ...record, fkCostID: r.id });
					updateCost(r.id, { Balance: roundHalfEven(cost.Balance + r.back) });
				}
			});
			logAudit({
				entity: "Payment",
				recordId: p.id,
				action: "Updated",
				field: "ynNSF",
				oldValue: false,
				newValue: true,
				reason: i.reason,
				userId: i.userId,
			});
			done("Recorded as returned.");
			continue;
		}

		const entry = row.entry && i.entries.find((e) => e.id === row.entry?.id);
		if (!entry) {
			skip(msg("MSG_GLOBAL_E21"));
			continue;
		}
		const state = receiptState(entry, i.entries, i.statuses);
		if (state === "Bounced") {
			skip(parts("MSG_PAY_E07", [formatMoney(row.amount), row.client]));
			continue;
		}
		if (state === "Reversed") {
			skip(msg("MSG_PAY_E17"));
			continue;
		}
		const eff = effectiveAmounts(entry, i.entries, i.entryTickets, i.statuses);
		const when = now();
		const snap = createSnapShot({
			FileName: entry.ReceiptNumber ?? 0,
			FileNameFull: `trust-receipt-bounced-${entry.ReceiptNumber ?? entry.id}.pdf`,
			ReportName: "Bounced Trust Receipt",
			ReportCode: "trust-receipt-bounced",
			DateCreated: localDate(),
			TimeCreated: when.time,
			ynIsPDF: true,
			ynArchived: false,
			fkUserID: i.userId,
			ynDeleted: false,
		});
		const nsf = createClientTrustTransaction({
			fkClientID: entry.fkClientID,
			fkClientTrustTransactionStatusID: "cts-0005",
			fkBankAccountID: entry.fkBankAccountID,
			fkOfficeReceivingPaymentID: entry.fkOfficeReceivingPaymentID,
			DateTimeStamp: when.stamp,
			TimeStamp: localDate(),
			Credit: 0,
			Debit: eff.total,
			fkPaymentTypeID: entry.fkPaymentTypeID,
			ynCleared: false,
			ynClearedByDeposit: false,
			fkReversedEntryID: entry.id,
			Reason: i.reason,
			fkUserID: i.userId,
			DateBounced: i.dateReturned,
			fkSnapshotID: snap.id,
		});
		for (const [ticketId, amount] of eff.byTicket)
			createClientTrustTransactionTickets({
				fkClientTrustTransactionID: nsf.id,
				fkTicketID: ticketId,
				Amount: amount,
			});
		logAudit({
			entity: "ClientTrustTransaction",
			recordId: nsf.id,
			action: "Created",
			reason: i.reason,
			userId: i.userId,
		});
		// A ticket left with a negative book balance gets the shortfall warning (MSG_GLOBAL_W01).
		const settings = trustBalances({
			entries: allClientTrustTransactions(),
			entryTickets: allClientTrustTransactionTickets(),
			statuses: i.statuses,
			paymentTypes: i.types,
			deposits: allDepositTrusts(),
			daysChequeClears: i.daysChequeClears,
			today: localDate(),
		});
		const short = shortfallTickets(settings).filter((t) => eff.byTicket.has(t));
		done(
			short.length
				? `Recorded as returned. ${msg("MSG_GLOBAL_W01")}`
				: "Recorded as returned.",
		);
	}
	return out;
}
