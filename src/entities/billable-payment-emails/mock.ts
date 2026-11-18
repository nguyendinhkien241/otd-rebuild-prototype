import type { BillablePaymentEmails } from "./model/types";

// One row per ticket drawn by a trust fee-payment transfer. ctf-0008 is the reversed transfer (not listed any more when unsent).
// [fkClientTrustTransferID, fkClientID, fkTicketID, ynEmailSent]
const ROWS: [string, string, string, boolean][] = [
	["ctf-0004", "cli-0013", "tkt-0045", true],
	["ctf-0006", "cli-0011", "tkt-0049", false],
	["ctf-0008", "cli-0003", "tkt-0063", false],
	["ctf-0009", "cli-0003", "tkt-0063", false],
	["ctf-0010", "cli-0002", "tkt-0066", true],
	["ctf-0010", "cli-0002", "tkt-0067", false],
];

export const mockBillablePaymentEmails: BillablePaymentEmails[] = ROWS.map(
	([fkClientTrustTransferID, fkClientID, fkTicketID, ynEmailSent], i) => ({
		id: `bpe-${String(i + 1).padStart(4, "0")}`,
		fkClientTrustTransferID,
		fkClientID,
		fkTicketID,
		ynEmailSent,
	}),
);
