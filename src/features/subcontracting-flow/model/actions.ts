import { logAudit } from "@/entities/audit-entry";
import { createReportHistory } from "@/entities/report-history";
import { allSnapShots, createSnapShot } from "@/entities/snap-shot";
import {
	createSubPayment,
	getSubPayment,
	updateSubPayment,
} from "@/entities/sub-payment";
import { updateTicket } from "@/entities/ticket";
import { localDate } from "@/shared/lib/format";

const pad = (n: number) => String(n).padStart(2, "0");
const nowTime = () => {
	const d = new Date();
	return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
};

/** A line the dialog saves: a new payment (`id` is a temporary `new-n`) or an edited Unpaid one. */
export interface SaveLine {
	id: string;
	isNew: boolean;
	Amount: number;
	DatePaid?: string;
	ChequeNumber?: string;
}

/** SCR-SUB-02 "Save", step 4: the fee when it changed, new payments, edited Unpaid payments, one audit entry per
 *  creation and per changed field (BR-FIRM-23). Warnings and validation come before this call. */
export function savePayments(input: {
	ticketId: string;
	agentId: string;
	/** New fee to pay (`value` undefined clears it), only when it differs from the stored one. */
	fee?: { value: number | undefined };
	lines: SaveLine[];
	userId: string;
}): void {
	if (input.fee)
		updateTicket(input.ticketId, { ReferralAmountToPay: input.fee.value });
	for (const l of input.lines) {
		const chequeNumber = l.ChequeNumber?.trim() || undefined;
		if (l.isNew) {
			const created = createSubPayment({
				fkTicketID: input.ticketId,
				fkAgentID: input.agentId,
				Amount: l.Amount,
				DatePaid: l.DatePaid || undefined,
				ChequeNumber: chequeNumber,
				ynVoid: false,
				ynDeleted: false,
			});
			logAudit({
				entity: "SubPayment",
				recordId: created.id,
				action: "Created",
				field: "Amount",
				newValue: l.Amount,
				userId: input.userId,
			});
			continue;
		}
		const old = getSubPayment(l.id);
		if (!old) continue;
		const changes: {
			field: string;
			from?: string | number;
			to?: string | number;
		}[] = [];
		if (old.Amount !== l.Amount)
			changes.push({ field: "Amount", from: old.Amount, to: l.Amount });
		if ((old.DatePaid ?? "") !== (l.DatePaid ?? ""))
			changes.push({ field: "DatePaid", from: old.DatePaid, to: l.DatePaid });
		if ((old.ChequeNumber ?? "") !== (chequeNumber ?? ""))
			changes.push({
				field: "ChequeNumber",
				from: old.ChequeNumber,
				to: chequeNumber,
			});
		if (changes.length === 0) continue;
		updateSubPayment(l.id, {
			Amount: l.Amount,
			DatePaid: l.DatePaid || undefined,
			ChequeNumber: chequeNumber,
		});
		for (const c of changes)
			logAudit({
				entity: "SubPayment",
				recordId: l.id,
				action: "Updated",
				field: c.field,
				oldValue: c.from,
				newValue: c.to,
				userId: input.userId,
			});
	}
}

/** VAL-SUB-02 / BR-SUB-06: void a payment with a reason; it leaves every total. */
export function voidPayment(input: {
	id: string;
	reason: string;
	userId: string;
}): void {
	updateSubPayment(input.id, {
		ynVoid: true,
		VoidReason: input.reason,
		fkVoidUserID: input.userId,
		VoidDate: new Date().toISOString().slice(0, 19),
	});
	logAudit({
		entity: "SubPayment",
		recordId: input.id,
		action: "Voided",
		reason: input.reason,
		userId: input.userId,
	});
}

/** REQ-SUB-07: take the agent company off the ticket; the fee and every old payment stay. */
export function removeAgent(ticketId: string): void {
	updateTicket(ticketId, { fkAgentID: undefined });
}

/** One worksheet issued for a ticket: a report history line and a saved PDF (REQ-SUB-03). */
function issueWorksheet(
	ticket: { id: string; POT: string },
	companyName: string,
	note: string,
	user: { id: string; name: string },
): void {
	const today = localDate();
	createReportHistory({
		fkTicketID: ticket.id,
		Date: today,
		ReportName: "Sub Contracting",
		Notes: `${note}: ${companyName}`,
		User: user.name,
		ynDeleted: false,
	});
	const next = allSnapShots().reduce((m, s) => Math.max(m, s.FileName), 0) + 1;
	createSnapShot({
		fkTicketID: ticket.id,
		FileName: next,
		FileNameFull: `sub-worksheet-${ticket.POT}.pdf`,
		ReportName: "Sub-contract Worksheet",
		ReportCode: "sub-worksheet",
		DateCreated: today,
		TimeCreated: nowTime(),
		ynIsPDF: true,
		fkUserID: user.id,
		ynDeleted: false,
	});
}

/** SCR-SUB-01 "Transfer", step 4: give each ticket to the company (with the fee when the cell has a number),
 *  then issue its worksheet. All checks and warnings come before this call. */
export function transferTickets(input: {
	tickets: { id: string; POT: string; fee?: number }[];
	agentId: string;
	companyName: string;
	user: { id: string; name: string };
}): void {
	for (const t of input.tickets) {
		updateTicket(t.id, {
			fkAgentID: input.agentId,
			...(t.fee !== undefined ? { ReferralAmountToPay: t.fee } : {}),
		});
		issueWorksheet(t, input.companyName, "Transfered To", input.user);
	}
}

/** SCR-SUB-01 "Re-issue": a new worksheet for the company the tickets are already assigned to; no Ticket write. */
export function reissueWorksheet(input: {
	tickets: { id: string; POT: string }[];
	companyName: string;
	user: { id: string; name: string };
}): void {
	for (const t of input.tickets)
		issueWorksheet(t, input.companyName, "Re-issued To", input.user);
}
