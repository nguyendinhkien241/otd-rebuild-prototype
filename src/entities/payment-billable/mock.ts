import type { PaymentBillable } from "./model/types";

// Allocation of a Payment to a fee line. Voids, NSF and refunds add negative rows (AmountPaid < 0); Bad Debt rows pay 0 and clear the balance.
// pay-0017 is the reversed trust-fee payment (second row reverses the first).
// [fkPaymentID, fkBillableID, PreviousBalance, PaymentOrder, AmountPaid, NewBalance]
const ROWS: [string, string, number, number, number, number][] = [
	["pay-0001", "tbl-0002", 339, 1, 339, 0],
	["pay-0002", "tbl-0003", 113, 1, 113, 0],
	["pay-0003", "tbl-0008", 508.5, 1, 508.5, 0],
	["pay-0004", "tbl-0009", 169.5, 1, 169.5, 0],
	["pay-0005", "tbl-0010", 282.5, 1, 250, 32.5],
	["pay-0006", "tbl-0012", 452, 1, 452, 0],
	["pay-0007", "tbl-0015", 339, 1, 339, 0],
	["pay-0008", "tbl-0014", 508.5, 1, 508.5, 0],
	["pay-0009", "tbl-0020", 508.5, 1, 508.5, 0],
	["pay-0010", "tbl-0021", 282.5, 1, 282.5, 0],
	["pay-0011", "tbl-0019", 452, 1, 452, 0],
	["pay-0012", "tbl-0014", 0, 1, -508.5, 508.5],
	["pay-0013", "tbl-0020", 0, 1, -508.5, 0],
	["pay-0014", "tbl-0025", 1356, 1, 700, 656],
	["pay-0015", "tbl-0021", 0, 1, -100, 100],
	["pay-0016", "tbl-0028", 169.5, 1, 169.5, 0],
	["pay-0017", "tbl-0022", 113, 1, 113, 0],
	["pay-0017", "tbl-0022", 0, 2, -113, 113],
	["pay-0018", "tbl-0030", 339, 1, 339, 0],
	["pay-0019", "tbl-0014", 508.5, 1, 200, 308.5],
	["pay-0020", "tbl-0025", 656, 1, 400, 256],
	["pay-0021", "tbl-0022", 113, 1, 113, 0],
	["pay-0022", "tbl-0026", 904, 1, 904, 0],
	["pay-0023", "tbl-0033", 678, 1, 400, 278],
	["pay-0024", "tbl-0035", 113, 1, 113, 0],
	["pay-0025", "tbl-0040", 282.5, 1, 282.5, 0],
	["pay-0026", "tbl-0037", 169.5, 1, 169.5, 0],
	["pay-0027", "tbl-0011", 96.05, 1, 0, 0],
	["pay-0027", "tbl-0013", 113, 2, 0, 0],
	["pay-0028", "tbl-0042", 169.5, 1, 113, 56.5],
	["pay-0028", "tbl-0042", 56.5, 2, -113, 169.5],
	["pay-0029", "tbl-0047", 508.5, 1, 508.5, 0],
	["pay-0030", "tbl-0042", 169.5, 1, 169.5, 0],
	["pay-0031", "tbl-0051", 96.05, 1, 96.05, 0],
	["pay-0032", "tbl-0052", 96.05, 1, 96.05, 0],
	["pay-0033", "tbl-0056", 113, 1, 113, 0],
	["pay-0034", "tbl-0049", 96.05, 1, 96.05, 0],
	["pay-0035", "tbl-0055", 113, 1, 113, 0],
	["pay-0036", "tbl-0050", 169.5, 1, 100, 69.5],
	["pay-0037", "tbl-0053", 169.5, 1, 100, 69.5],
];

export const mockPaymentBillables: PaymentBillable[] = ROWS.map(
	(
		[
			fkPaymentID,
			fkBillableID,
			PreviousBalance,
			PaymentOrder,
			AmountPaid,
			NewBalance,
		],
		i,
	) => ({
		id: `pbl-${String(i + 1).padStart(4, "0")}`,
		fkPaymentID,
		fkBillableID,
		PreviousBalance,
		PaymentOrder,
		AmountPaid,
		NewBalance,
	}),
);
