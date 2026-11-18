import { logAudit } from "@/entities/audit-entry";
import type { Case } from "@/entities/case";
import {
	type ClientTrustTransactionCreditCardType,
	createClientTrustTransaction,
} from "@/entities/client-trust-transaction";
import { createClientTrustTransactionTickets } from "@/entities/client-trust-transaction-tickets";
import { type Cost, updateCost } from "@/entities/cost";
import { createDeposit } from "@/entities/deposit";
import { createDepositLine } from "@/entities/deposit-line";
import { createInvoice, type Invoice } from "@/entities/invoice";
import { issueNumber } from "@/entities/number-sequence";
import {
	createPayment,
	type Payment,
	type PaymentCreditCardType,
	updatePayment,
} from "@/entities/payment";
import { createPaymentBillable } from "@/entities/payment-billable";
import { createPaymentCost } from "@/entities/payment-cost";
import { createPaymentTickets } from "@/entities/payment-tickets";
import { createSnapShot } from "@/entities/snap-shot";
import type { TaxRate } from "@/entities/tax-rate";
import type { Ticket } from "@/entities/ticket";
import {
	type TicketBillable,
	updateTicketBillable,
} from "@/entities/ticket-billable";
import {
	caseIssuedTotal,
	feeOwing,
	planInvoiceIssue,
	roundHalfEven,
	ticketOwing,
} from "@/shared/lib/ticket-money";

/** One line of "Billables and Disbursements Owing" chosen for the payment, in the order it was chosen. */
export interface ChosenLine {
	id: string;
	kind: "fee" | "cost";
	/** Amount owing shown on screen (trial amount after CAP for an Uninvoiced fee). */
	owing: number;
	/** Amount allocated by the user. */
	alloc: number;
	description: string;
}

export type OverpayChoice = "owing-and-trust" | "all-trust";

export interface RecordInput {
	ticket: Ticket;
	kase: Case;
	clientName: string;
	fees: TicketBillable[];
	costs: Cost[];
	/** Every fee line and invoice (the CAP milestone of the Case, BR-BIL-09). */
	allFees: TicketBillable[];
	invoices: Invoice[];
	taxRates: TaxRate[];
	caseTicketIds: string[];
	lines: ChosenLine[];
	amount: number;
	choice: OverpayChoice | undefined;
	typeId: string;
	typeCode: string | undefined;
	cardType: PaymentCreditCardType | undefined;
	nameOnCheque: string;
	chequeDate: string | undefined;
	receivedFrom: string;
	officeId: string;
	accountId: string;
	date: string;
	userId: string;
}

export type RecordResult =
	| { error: string }
	| { receiptNumber: number; snapshotId: string; trustOnly: boolean };

const TRUST_BY_OFFICE: Record<string, string> = {
	"off-0001": "bka-0003",
	"off-0002": "bka-0005",
	"off-0003": "bka-0006",
};

function pad(n: number): string {
	return String(n).padStart(2, "0");
}
function stamp(d: Date): string {
	return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
}
function sum(values: number[]): number {
	return roundHalfEven(values.reduce((a, b) => a + b, 0));
}

/** Trust receipt of the part of the payment that goes to Trust (REQ-TRU-16): entry plus its ticket line. */
function writeTrustReceipt(
	i: RecordInput,
	credit: number,
	receiptNumber: number,
	snapshotId: string,
	now: Date,
) {
	const card = i.typeCode === "credit_card" || i.typeCode === "debit";
	const account = card
		? "bka-0004"
		: (TRUST_BY_OFFICE[i.officeId] ?? "bka-0003");
	const entry = createClientTrustTransaction({
		fkClientID: i.ticket.fkClientID,
		fkClientTrustTransactionStatusID: "cts-0001",
		fkBankAccountID: account,
		fkOfficeReceivingPaymentID: i.officeId,
		DateTimeStamp: stamp(now),
		TimeStamp: i.chequeDate ?? i.date,
		Credit: credit,
		Debit: 0,
		fkPaymentTypeID: i.typeId,
		CreditCardType: i.cardType as
			| ClientTrustTransactionCreditCardType
			| undefined,
		NameOnCheque: i.nameOnCheque.trim() || undefined,
		PaymentReceivedFrom: i.receivedFrom.trim() || undefined,
		ynCleared: false,
		ynClearedByDeposit: false,
		fkUserID: i.userId,
		ReceiptNumber: receiptNumber,
		fkSnapshotID: snapshotId,
	});
	createClientTrustTransactionTickets({
		fkClientTrustTransactionID: entry.id,
		fkTicketID: i.ticket.id,
		Amount: credit,
	});
}

/** Record a new receipt (SCR-PAY-01 "Process Payment", REQ-PAY-01, BR-PAY-04, 05, 17). Order: plan the invoice
 *  of the Uninvoiced lines, take the numbers, then write. An error before the writes leaves nothing written. */
export function recordPayment(i: RecordInput): RecordResult {
	const now = new Date();
	const allTrust = i.choice === "all-trust";
	const lines = allTrust ? [] : i.lines;
	const chosen = new Set(lines.map((l) => l.id));
	const unFees = i.fees.filter((f) => chosen.has(f.id) && !f.fkInvoiceID);
	const unCosts = i.costs.filter((c) => chosen.has(c.id) && !c.fkInvoiceID);

	// Invoice of the Uninvoiced lines first (REQ-BIL-07), numbers taken only when every check has passed.
	const plan =
		unFees.length + unCosts.length > 0
			? planInvoiceIssue({
					ticket: i.ticket,
					fees: unFees,
					costs: unCosts,
					capCase: i.kase,
					issuedTotal: caseIssuedTotal(i.caseTicketIds, i.allFees, i.invoices),
					taxRates: i.taxRates,
					nextInvoiceNumber: () => issueNumber("invoice"),
					userId: i.userId,
					now,
				})
			: undefined;
	if (plan?.error) return { error: plan.error };

	const receiptNumber = issueNumber("receipt");
	if (receiptNumber === undefined) return { error: "MSG_GLOBAL_E15" };
	const slipNumber =
		!allTrust && i.typeCode === "e_transfer"
			? issueNumber("deposit-slip")
			: undefined;
	if (!allTrust && i.typeCode === "e_transfer" && slipNumber === undefined)
		return { error: "MSG_GLOBAL_E15" };

	// Writes.
	if (plan) {
		const snap = createSnapShot(plan.snapshot);
		const inv = createInvoice({ ...plan.invoice, fkSnapshotID: snap.id });
		for (const { id, ...cap } of plan.feeUpdates)
			updateTicketBillable(id, { ...cap, fkInvoiceID: inv.id });
		for (const id of plan.costIds) updateCost(id, { fkInvoiceID: inv.id });
		logAudit({
			entity: "Invoice",
			recordId: inv.id,
			action: "Created",
			userId: i.userId,
		});
	}
	const capById = new Map(plan?.feeUpdates.map((u) => [u.id, u]) ?? []);

	const selectedOwing = sum(lines.map((l) => l.owing));
	const payAmount = allTrust
		? 0
		: i.choice === "owing-and-trust"
			? selectedOwing
			: i.amount;
	const trustCredit = allTrust
		? i.amount
		: i.choice === "owing-and-trust"
			? roundHalfEven(i.amount - selectedOwing)
			: 0;
	const receiptSnap = createSnapShot({
		fkTicketID: allTrust ? undefined : i.ticket.id,
		FileName: receiptNumber,
		FileNameFull: `${allTrust ? "trust-receipt" : "receipt"}-${receiptNumber}.pdf`,
		ReportName: allTrust
			? `Trust Receipt ${receiptNumber}`
			: `Receipt ${receiptNumber}`,
		ReportCode: allTrust ? "trust-receipt" : "receipt-general",
		DateCreated: i.date,
		TimeCreated: `${pad(now.getHours())}:${pad(now.getMinutes())}`,
		ynIsPDF: true,
		ynArchived: false,
		fkUserID: i.userId,
		ynDeleted: false,
	});

	if (allTrust) {
		writeTrustReceipt(i, trustCredit, receiptNumber, receiptSnap.id, now);
		logAudit({
			entity: "ClientTrustTransaction",
			recordId: i.ticket.id,
			action: "Created",
			userId: i.userId,
		});
		return {
			receiptNumber,
			snapshotId: receiptSnap.id,
			trustOnly: true,
		};
	}

	// Owing of the ticket before and after (BR-PAY-05).
	const paidOf = new Map(lines.map((l) => [l.id, l.alloc] as const));
	const before = ticketOwing(i.fees, i.costs);
	const afterFees = i.fees.map((f) => {
		const cap = capById.get(f.id);
		const invoiced = cap
			? { ...f, Total: cap.Total, fkInvoiceID: "issued" }
			: f;
		return {
			...invoiced,
			TotalPaid: roundHalfEven(f.TotalPaid + (paidOf.get(f.id) ?? 0)),
		};
	});
	const afterCosts = i.costs.map((c) => ({
		...c,
		Balance: roundHalfEven(c.Balance - (paidOf.get(c.id) ?? 0)),
	}));
	const after = ticketOwing(afterFees, afterCosts);
	const paidTotal = sum(lines.map((l) => l.alloc));

	const payment = createPayment({
		RecordType: "general-receipt",
		ReceiptNumber: receiptNumber,
		fkTicketID: i.ticket.id,
		fkClientID: i.ticket.fkClientID,
		Date: i.date,
		DateTimeStamp: stamp(now),
		Amount: payAmount,
		fkPaymentTypeID: i.typeId,
		CreditCardType: i.typeCode === "credit_card" ? i.cardType : undefined,
		NameOnCheque: i.nameOnCheque.trim() || undefined,
		ChequeDate: i.chequeDate,
		PaymentReceivedFrom: i.receivedFrom.trim() || undefined,
		OldBalance: before,
		Balance: after,
		TNR: selectedOwing,
		TNS: roundHalfEven(selectedOwing - paidTotal),
		fkSnapshotID: receiptSnap.id,
		fkOfficeReceivingPaymentID: i.officeId,
		fkBankAccountID: i.accountId,
		ynVoid: false,
		ynNSF: false,
		fkUserID: i.userId,
	});
	createPaymentTickets({ fkPaymentID: payment.id, fkTicketID: i.ticket.id });

	lines.forEach((l, index) => {
		if (l.alloc <= 0) return;
		const record = {
			fkPaymentID: payment.id,
			PreviousBalance: l.owing,
			PaymentOrder: index + 1,
			AmountPaid: l.alloc,
			NewBalance: roundHalfEven(l.owing - l.alloc),
		};
		if (l.kind === "fee") {
			const fee = i.fees.find((f) => f.id === l.id);
			createPaymentBillable({ ...record, fkBillableID: l.id });
			if (fee)
				updateTicketBillable(l.id, {
					TotalPaid: roundHalfEven(fee.TotalPaid + l.alloc),
				});
		} else {
			const cost = i.costs.find((c) => c.id === l.id);
			createPaymentCost({ ...record, fkCostID: l.id });
			if (cost)
				updateCost(l.id, { Balance: roundHalfEven(cost.Balance - l.alloc) });
		}
	});

	// An e-transfer goes onto its own deposit slip at once (BR-PAY-17).
	if (i.typeCode === "e_transfer" && slipNumber !== undefined) {
		const slipSnap = createSnapShot({
			FileName: slipNumber,
			FileNameFull: `deposit-slip-${slipNumber}.pdf`,
			ReportName: `Deposit Slip ${slipNumber}`,
			ReportCode: "deposit-slip",
			DateCreated: i.date,
			TimeCreated: `${pad(now.getHours())}:${pad(now.getMinutes())}`,
			ynIsPDF: true,
			ynArchived: false,
			fkUserID: i.userId,
			ynDeleted: false,
		});
		const deposit = createDeposit({
			DepositNumber: slipNumber,
			DepositKind: "e-transfer",
			fkBankAccountID: i.accountId,
			fkOfficeID: i.officeId,
			Date: i.date,
			CashAmount: 0,
			ChequeAmount: 0,
			VisaAmount: 0,
			McAmount: 0,
			AmexAmount: 0,
			DebitAmount: 0,
			OtherAmount: payAmount,
			CoinAmt: 0,
			Num5: 0,
			Num10: 0,
			Num20: 0,
			Num50: 0,
			Num100: 0,
			fkSnapshotID: slipSnap.id,
		});
		createDepositLine({
			fkDepositID: deposit.id,
			PaymentID: payment.id,
			fkPaymentTypeID: i.typeId,
			Amount: payAmount,
			Client: i.clientName,
		});
		updatePayment(payment.id, { fkDepositID: deposit.id });
		logAudit({
			entity: "Deposit",
			recordId: deposit.id,
			action: "Created",
			userId: i.userId,
		});
	}

	// The remainder is its own Trust Receipt with its own number (plan: Payment and trust receipt each take one).
	if (trustCredit > 0) {
		const trustNumber = issueNumber("receipt") ?? receiptNumber;
		const trustSnap = createSnapShot({
			fkTicketID: undefined,
			FileName: trustNumber,
			FileNameFull: `trust-receipt-${trustNumber}.pdf`,
			ReportName: `Trust Receipt ${trustNumber}`,
			ReportCode: "trust-receipt",
			DateCreated: i.date,
			TimeCreated: `${pad(now.getHours())}:${pad(now.getMinutes())}`,
			ynIsPDF: true,
			ynArchived: false,
			fkUserID: i.userId,
			ynDeleted: false,
		});
		writeTrustReceipt(i, trustCredit, trustNumber, trustSnap.id, now);
	}
	logAudit({
		entity: "Payment",
		recordId: payment.id,
		action: "Created",
		userId: i.userId,
	});
	return {
		receiptNumber,
		snapshotId: receiptSnap.id,
		trustOnly: false,
	};
}

export interface EditInput {
	payment: Payment;
	ticketFees: TicketBillable[];
	ticketCosts: Cost[];
	/** Net amount of this payment on each line before the edit (feeId or costId). */
	previous: Map<string, number>;
	lines: ChosenLine[];
	nameOnCheque: string;
	chequeDate: string | undefined;
	receivedFrom: string;
	officeId: string;
	date: string;
	reason: string;
	userId: string;
}

/** Edit a receipt that is not on a deposit yet (REQ-PAY-03, BR-PAY-06). Amount, type and account stay.
 *  A changed allocation adds a negative record for the old one, then the new one; one audit entry per field. */
export function savePaymentEdit(i: EditInput) {
	const p = i.payment;
	const changes: { field: string; oldValue: string; newValue: string }[] = [];
	const diff = (field: string, oldValue: unknown, newValue: unknown) => {
		const a =
			oldValue === undefined || oldValue === null ? "" : String(oldValue);
		const b =
			newValue === undefined || newValue === null ? "" : String(newValue);
		if (a !== b) changes.push({ field, oldValue: a, newValue: b });
	};
	diff("NameOnCheque", p.NameOnCheque, i.nameOnCheque.trim() || undefined);
	diff("ChequeDate", p.ChequeDate, i.chequeDate);
	diff(
		"PaymentReceivedFrom",
		p.PaymentReceivedFrom,
		i.receivedFrom.trim() || undefined,
	);
	diff("fkOfficeReceivingPaymentID", p.fkOfficeReceivingPaymentID, i.officeId);
	diff("Date", p.Date, i.date);

	const next = new Map(i.lines.map((l) => [l.id, l.alloc] as const));
	const ids = new Set([...i.previous.keys(), ...next.keys()]);
	let allocationChanged = false;
	for (const id of ids)
		if (Math.abs((next.get(id) ?? 0) - (i.previous.get(id) ?? 0)) > 0.004)
			allocationChanged = true;

	let order = 0;
	const paidNow = new Map<string, number>();
	if (allocationChanged) {
		const describe = (m: Map<string, number>) =>
			[...m.entries()]
				.filter(([, v]) => v > 0)
				.map(([k, v]) => `${k}: ${v.toFixed(2)}`)
				.join(", ");
		diff("Allocation", describe(i.previous), describe(next));
		for (const id of ids) {
			const old = i.previous.get(id) ?? 0;
			const now = next.get(id) ?? 0;
			const fee = i.ticketFees.find((f) => f.id === id);
			const cost = fee ? undefined : i.ticketCosts.find((c) => c.id === id);
			if (!fee && !cost) continue;
			const owingNow = fee ? feeOwing(fee) : (cost?.Balance ?? 0);
			const record = (amount: number, previous: number) => ({
				fkPaymentID: p.id,
				PreviousBalance: roundHalfEven(previous),
				PaymentOrder: ++order,
				AmountPaid: amount,
				NewBalance: roundHalfEven(previous - amount),
			});
			let running = owingNow;
			if (old > 0) {
				const rec = record(-old, running);
				running = roundHalfEven(running + old);
				if (fee) createPaymentBillable({ ...rec, fkBillableID: id });
				else createPaymentCost({ ...rec, fkCostID: id });
			}
			if (now > 0) {
				const rec = record(now, running);
				if (fee) createPaymentBillable({ ...rec, fkBillableID: id });
				else createPaymentCost({ ...rec, fkCostID: id });
			}
			paidNow.set(id, now - old);
			if (fee)
				updateTicketBillable(id, {
					TotalPaid: roundHalfEven(fee.TotalPaid + now - old),
				});
			else if (cost)
				updateCost(id, { Balance: roundHalfEven(cost.Balance - (now - old)) });
		}
	}

	const afterFees = i.ticketFees.map((f) => ({
		...f,
		TotalPaid: roundHalfEven(f.TotalPaid + (paidNow.get(f.id) ?? 0)),
	}));
	const afterCosts = i.ticketCosts.map((c) => ({
		...c,
		Balance: roundHalfEven(c.Balance - (paidNow.get(c.id) ?? 0)),
	}));
	updatePayment(p.id, {
		NameOnCheque: i.nameOnCheque.trim() || undefined,
		ChequeDate: i.chequeDate,
		PaymentReceivedFrom: i.receivedFrom.trim() || undefined,
		fkOfficeReceivingPaymentID: i.officeId,
		Date: i.date,
		...(allocationChanged
			? { Balance: ticketOwing(afterFees, afterCosts) }
			: {}),
	});
	for (const c of changes)
		logAudit({
			entity: "Payment",
			recordId: p.id,
			action: "Updated",
			field: c.field,
			oldValue: c.oldValue,
			newValue: c.newValue,
			reason: i.reason,
			userId: i.userId,
		});
}
