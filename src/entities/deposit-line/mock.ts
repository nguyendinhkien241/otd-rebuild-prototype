import type { DepositLine } from "./model/types";

// One row per receipt on a general deposit slip (dep-0004 holds only "Other Payment" lines and the trust cheque).
// [fkDepositID, PaymentID, fkPaymentTypeID, Amount, Client, ChequeType?]
const ROWS: [string, string, string, number, string, string?][] = [
	["dep-0001", "pay-0001", "pty-0006", 355.95, "Gill Brothers Transport Inc."],
	["dep-0002", "pay-0002", "pty-0001", 113, "Mohammed Al-Rashid"],
	["dep-0003", "pay-0003", "pty-0005", 559.5, "Luca Rossi"],
	["dep-0005", "pay-0006", "pty-0002", 452, "Sarah Macdonald", "Cheque"],
	["dep-0006", "pay-0007", "pty-0002", 355.95, "Ryan O'Connor", "Cheque"],
	["dep-0007", "pay-0008", "pty-0002", 508.5, "Victor Alvarez", "Cheque"],
	["dep-0008", "pay-0009", "pty-0007", 508.5, "Andrew Kowalski"],
	["dep-0009", "pay-0010", "pty-0001", 282.5, "Andrew Kowalski"],
	["dep-0009", "pay-0011", "pty-0001", 452, "Sarah Macdonald"],
	["dep-0010", "pay-0014", "pty-0007", 700, "Benjamin Cohen"],
	["dep-0011", "pay-0016", "pty-0005", 169.5, "Tyler Brooks"],
	["dep-0012", "pay-0018", "pty-0001", 390, "Hannah Lindqvist"],
	["dep-0012", "pay-0019", "pty-0001", 200, "Victor Alvarez"],
	["dep-0013", "pay-0020", "pty-0007", 400, "Benjamin Cohen"],
	["dep-0014", "pay-0022", "pty-0002", 904, "Mohammed Al-Rashid", "Cheque"],
	["dep-0015", "pay-0023", "pty-0002", 400, "Priya Raman", "Cheque"],
	["dep-0015", "pay-0026", "pty-0001", 220.5, "Grace Nguyen"],
	["dep-0016", "pay-0024", "pty-0006", 113, "Mohammed Al-Rashid"],
	["dep-0017", "pay-0025", "pty-0013", 282.5, "Leila Karimi"],
	["dep-0018", "pay-0029", "pty-0006", 525.45, "Jamal Robinson"],
	["dep-0019", "pay-0030", "pty-0002", 220.5, "Noor Rahimi", "Cheque"],
	["dep-0019", "pay-0031", "pty-0001", 96.05, "Priya Raman"],
	["dep-0020", "pay-0032", "pty-0007", 96.05, "Priya Raman"],
	["dep-0021", "pay-0033", "pty-0005", 113, "Oliver Wright"],
	["dep-0022", "pay-0036", "pty-0001", 100, "Kevin O'Brien"],
];

export const mockDepositLines: DepositLine[] = ROWS.map(
	(
		[fkDepositID, PaymentID, fkPaymentTypeID, Amount, Client, ChequeType],
		i,
	) => ({
		id: `dpl-${String(i + 1).padStart(4, "0")}`,
		fkDepositID,
		PaymentID,
		fkPaymentTypeID,
		Amount,
		Client,
		...(ChequeType ? { ChequeType } : {}),
	}),
);
