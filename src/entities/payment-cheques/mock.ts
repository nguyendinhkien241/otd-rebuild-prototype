import type { PaymentCheques } from "./model/types";

/** Date in the calendar month k months from now (k = -1 is last month); the day is clamped to the month length. */
const mo = (k: number, day: number) => {
	const t = new Date();
	const y = t.getUTCFullYear();
	const m = t.getUTCMonth() + k;
	const last = new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
	return new Date(Date.UTC(y, m, Math.min(day, last)))
		.toISOString()
		.slice(0, 10);
};

// "Other Payment" lines of general deposit dep-0004: unrelated cheque, a voided cash line, and the trust cheque of transfer ctf-0004.
export const mockPaymentCheques: PaymentCheques[] = [
	{
		id: "pch-0001",
		fkDepositID: "dep-0004",
		Descriptions: "Court refund cheque",
		Amount: 75,
		ClientName: "Ministry of AG",
		fkPaymentTypeID: "pty-0002",
		ynVoid: false,
	},
	{
		id: "pch-0002",
		fkDepositID: "dep-0004",
		Descriptions: "Unidentified cash",
		Amount: 40,
		fkPaymentTypeID: "pty-0001",
		ynVoid: true,
		VoidReason: "Counted twice on the slip.",
		VoidDate: `${mo(-2, 13)}T11:10:00`,
	},
	{
		id: "pch-0003",
		fkDepositID: "dep-0004",
		Descriptions: "Trust cheque - fee payment",
		Amount: 220.5,
		fkPaymentTypeID: "pty-0002",
		fkClientTrustTransferID: "ctf-0004",
		ynVoid: false,
	},
];
