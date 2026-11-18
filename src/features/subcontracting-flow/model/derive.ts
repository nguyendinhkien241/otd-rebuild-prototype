import type { Case } from "@/entities/case";
import type { SubPayment } from "@/entities/sub-payment";
import type { Ticket } from "@/entities/ticket";

/** BR-SUB-01: the four states of a sub payment. */
export type PaymentStatus =
	| "Unpaid"
	| "Paid"
	| "Voided"
	| "Deleted with ticket";

/** S1 `paymentStatus` (BR-SUB-01). */
export function paymentStatus(
	p: Pick<SubPayment, "ynVoid" | "ynDeleted" | "DatePaid">,
): PaymentStatus {
	if (p.ynVoid) return "Voided";
	if (p.ynDeleted) return "Deleted with ticket";
	if (p.DatePaid) return "Paid";
	return "Unpaid";
}

/** One payment line as the money functions read it (a saved record or a draft in the dialog). */
export interface PayLine {
	fkAgentID: string;
	Amount: number;
	status: PaymentStatus;
}

const sum = (lines: PayLine[]) =>
	lines.reduce((s, l) => s + (Number.isFinite(l.Amount) ? l.Amount : 0), 0);

/** Σ Paid of one agent company on a ticket. */
export function paidTo(lines: PayLine[], agentId: string | undefined): number {
	if (!agentId) return 0;
	return sum(
		lines.filter((l) => l.fkAgentID === agentId && l.status === "Paid"),
	);
}

/** S2 `stillOwed` (BR-SUB-02): fee to pay minus what was paid to the agent company now assigned. */
export function stillOwed(
	fee: number | undefined,
	agentId: string | undefined,
	lines: PayLine[],
): number {
	const f = fee !== undefined && Number.isFinite(fee) ? fee : 0;
	return f - paidTo(lines, agentId);
}

/** S3 `leftToRecord` (BR-SUB-03): fee to pay minus every Unpaid or Paid line of the agent company now assigned. */
export function leftToRecord(
	fee: number | undefined,
	agentId: string | undefined,
	lines: PayLine[],
): number {
	const f = fee !== undefined && Number.isFinite(fee) ? fee : 0;
	if (!agentId) return f;
	return (
		f -
		sum(
			lines.filter(
				(l) =>
					l.fkAgentID === agentId &&
					(l.status === "Unpaid" || l.status === "Paid"),
			),
		)
	);
}

/** S4 `canAdd` (BR-SUB-14): a payment needs an agent company and a fee to pay above zero. */
export function canAdd(t: {
	fkAgentID?: string;
	ReferralAmountToPay?: number;
}): boolean {
	const fee = t.ReferralAmountToPay;
	return (
		Boolean(t.fkAgentID) && fee !== undefined && Number.isFinite(fee) && fee > 0
	);
}

/** VAL-CASE-04: a fee is not negative and has at most two decimals. */
export function isValidFee(n: number): boolean {
	return (
		Number.isFinite(n) &&
		n >= 0 &&
		Math.abs(n * 100 - Math.round(n * 100)) < 1e-6
	);
}

/** S6 `isDuplicateCheque` (VAL-SUB-04): same cheque number (trimmed, case-insensitive) on another payment
 *  that is not voided or soft-deleted. A blank cheque number is never compared. */
export function isDuplicateCheque(
	chequeNumber: string | undefined,
	selfId: string,
	payments: Pick<SubPayment, "id" | "ChequeNumber" | "ynVoid" | "ynDeleted">[],
): boolean {
	const key = chequeNumber?.trim().toLowerCase();
	if (!key) return false;
	return payments.some(
		(p) =>
			p.id !== selfId &&
			!p.ynVoid &&
			!p.ynDeleted &&
			p.ChequeNumber?.trim().toLowerCase() === key,
	);
}

/** S7 `missingForWorksheet` (BR-SUB-11): names of the worksheet fields that are empty (not `1stApp`, not `Time`). */
export function missingForWorksheet(
	ticket: Pick<Ticket, "POT" | "fkOffenseSectionID" | "fkOffenseWordingID">,
	kase: Pick<Case, "fkIconID" | "fkCourtID" | "TicketDate" | "fkOfficerID">,
): string[] {
	const out: string[] = [];
	if (!kase.fkIconID) out.push("ICON");
	if (!ticket.POT?.trim()) out.push("POT");
	if (!kase.fkCourtID) out.push("Court");
	if (!kase.TicketDate) out.push("Offence Date");
	if (!ticket.fkOffenseSectionID) out.push("Offence Section");
	if (!ticket.fkOffenseWordingID) out.push("Charge");
	if (!kase.fkOfficerID) out.push("Officer");
	return out;
}
