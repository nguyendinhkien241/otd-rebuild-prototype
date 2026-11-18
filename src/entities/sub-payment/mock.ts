import type { SubPayment } from "./model/types";

const DAY = 86_400_000;
const d = (n: number) =>
	new Date(Date.now() + n * DAY).toISOString().slice(0, 10);

// Tickets, agent companies and referral fees come from the cases mock (Ticket.fkAgentID, Ticket.ReferralAmountToPay):
// the W3b hand-over notes list the ticket values these rows rely on. agc-0005 (the office's own company) is never used.
// [ticket no, agent company no, amount, days ago paid (null = unpaid), cheque number, void reason, deleted with ticket]
type Row = [
	number,
	number,
	number,
	number | null,
	string | undefined,
	string?,
	boolean?,
];

const ROWS: Row[] = [
	// Outgoing case-24077: both tickets given to agc-0003.
	[43, 3, 60, 8, "CHQ-10452"],
	[43, 3, 60, null, "CHQ-10477"], // cheque written, not yet sent
	[44, 3, 95, 5, "CHQ-10452"], // same cheque number as the row above -> MSG_SUB_W04
	[
		44,
		3,
		95,
		9,
		"CHQ-10388",
		"Wrong amount entered; replaced by a new payment.",
	],
	[44, 2, 30, 20, "CHQ-10190"], // paid to the previous company (the ticket was reassigned, BR-SUB-09)
	[4, 2, 100, 4, "CHQ-10460"],
	[7, 1, 75, 14, "CHQ-10401"],
	[7, 1, 75, 3, "CHQ-10462"],
	[10, 2, 100, 10, "CHQ-10430"],
	[11, 1, 60, 6, "CHQ-10441"],
	[11, 1, 60, null, undefined],
	[16, 4, 90, null, "CHQ-10478"],
	[20, 1, 65, 6, "CHQ-10442"],
	[20, 1, 65, null, "CHQ-10479"],
	[22, 3, 95, null, undefined],
	[24, 4, 80, null, undefined, undefined, true], // ticket soft-deleted -> Deleted with ticket
	[25, 2, 45, 9, "CHQ-10431"],
	[25, 2, 45, null, undefined],
	[28, 4, 35, 7, "CHQ-10432"],
	[28, 4, 35, 2, "CHQ-10465"],
	[30, 3, 85, 7, "CHQ-10433", "Cheque issued to the wrong company"],
	[30, 3, 85, 2, "CHQ-10466"],
	[39, 1, 105, 11, "CHQ-10420"],
	[47, 2, 70, 15, "CHQ-10402"],
	[47, 2, 70, 8, "CHQ-10434"],
	[51, 4, 55, null, "CHQ-10480"],
	[51, 4, 55, null, "CHQ-10481"],
	[54, 2, 40, 5, "CHQ-10450"],
	[54, 2, 40, null, undefined],
	[56, 1, 75, 1, "CHQ-10467"],
	[58, 3, 60, null, undefined],
];

const pad = (n: number) => String(n).padStart(4, "0");

export const mockSubPayments: SubPayment[] = ROWS.map(
	([ticket, agent, amount, ago, cheque, voidReason, deleted], i) => ({
		id: `spy-${pad(i + 1)}`,
		fkTicketID: `tkt-${pad(ticket)}`,
		fkAgentID: `agc-${pad(agent)}`,
		Amount: amount,
		...(ago !== null ? { DatePaid: d(-ago) } : {}),
		...(cheque ? { ChequeNumber: cheque } : {}),
		ynVoid: voidReason !== undefined,
		...(voidReason !== undefined
			? {
					VoidReason: voidReason,
					fkVoidUserID: "usr-0001",
					VoidDate: `${d(-Math.max(1, (ago ?? 3) - 1))}T16:20:00`,
				}
			: {}),
		ynDeleted: deleted === true,
	}),
);
