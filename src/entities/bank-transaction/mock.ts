import type { BankTransaction } from "./model/types";

const DAY = 86_400_000;
const d = (n: number) =>
	new Date(Date.now() + n * DAY).toISOString().slice(0, 10);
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

// btt-0001 Adjustment, btt-0002 Opening outstanding cheque, btt-0003 Opening outstanding deposit.
// Opening items of bka-0003 sit before its cut-off date; the cheque #3399 stays uncleared (still outstanding in every closed month).
// Adjustments of bka-0003 / bka-0004 in closed months feed BankErrors of BankAccountReconciled; the soft-deleted rows do not.
type Row = [
	string, // DateTimeStamp
	string, // fkBankAccountID
	string, // Date
	number, // DebitAmount
	number, // CreditAmount
	string | undefined, // ChequeNumber
	string, // fkBankTransactionTypeID
	string | undefined, // Notes
	string | undefined, // DateCleared
	boolean, // ynDeleted
];
const ROWS: Row[] = [
	[
		`${mo(-5, 17)}T10:00:00`,
		"bka-0003",
		mo(-5, 17),
		45,
		0,
		"3295",
		"btt-0002",
		undefined,
		undefined,
		true,
	],
	[
		`${mo(-5, 18)}T10:05:00`,
		"bka-0003",
		mo(-5, 18),
		125,
		0,
		"3302",
		"btt-0002",
		undefined,
		mo(-4, 31),
		false,
	],
	[
		`${mo(-5, 18)}T10:10:00`,
		"bka-0003",
		mo(-5, 18),
		80,
		0,
		"3399",
		"btt-0002",
		undefined,
		undefined,
		false,
	],
	[
		`${mo(-5, 18)}T10:15:00`,
		"bka-0003",
		mo(-5, 18),
		0,
		60,
		undefined,
		"btt-0003",
		undefined,
		mo(-4, 31),
		false,
	],
	[
		`${mo(-4, 10)}T10:20:00`,
		"bka-0004",
		mo(-4, 10),
		5,
		0,
		undefined,
		"btt-0001",
		"Bank charge not yet recorded.",
		undefined,
		false,
	],
	[
		`${mo(-3, 6)}T10:25:00`,
		"bka-0004",
		mo(-3, 6),
		8.4,
		0,
		undefined,
		"btt-0001",
		"Card processing fee debited by the bank.",
		undefined,
		false,
	],
	[
		`${mo(-3, 20)}T10:30:00`,
		"bka-0003",
		mo(-3, 20),
		0,
		12.5,
		undefined,
		"btt-0001",
		"Bank interest credited but not yet recorded.",
		undefined,
		false,
	],
	[
		`${mo(-2, 14)}T10:35:00`,
		"bka-0003",
		mo(-2, 14),
		3.75,
		0,
		undefined,
		"btt-0001",
		"Bank service fee not yet recorded.",
		undefined,
		false,
	],
	[
		`${mo(-2, 20)}T10:40:00`,
		"bka-0003",
		mo(-2, 20),
		0,
		9.99,
		undefined,
		"btt-0001",
		"Entered twice.",
		undefined,
		true,
	],
	[
		`${d(-46)}T10:45:00`,
		"bka-0008",
		d(-46),
		55,
		0,
		"7001",
		"btt-0002",
		undefined,
		undefined,
		false,
	],
	[
		`${d(-46)}T10:50:00`,
		"bka-0008",
		d(-46),
		0,
		120,
		undefined,
		"btt-0003",
		undefined,
		undefined,
		false,
	],
	[
		`${mo(-1, 11)}T10:55:00`,
		"bka-0003",
		mo(-1, 11),
		0,
		25,
		undefined,
		"btt-0001",
		"Bank deposit error corrected by the bank.",
		undefined,
		false,
	],
	[
		`${d(-15)}T10:00:00`,
		"bka-0008",
		d(-15),
		18,
		0,
		undefined,
		"btt-0001",
		"Wire fee not yet recorded.",
		undefined,
		false,
	],
];

export const mockBankTransactions: BankTransaction[] = ROWS.map(
	(
		[
			DateTimeStamp,
			fkBankAccountID,
			Date_,
			DebitAmount,
			CreditAmount,
			ChequeNumber,
			fkBankTransactionTypeID,
			Notes,
			DateCleared,
			ynDeleted,
		],
		i,
	) => ({
		id: `btx-${String(i + 1).padStart(4, "0")}`,
		DateTimeStamp,
		fkBankAccountID,
		Date: Date_,
		DebitAmount,
		CreditAmount,
		...(ChequeNumber ? { ChequeNumber } : {}),
		fkBankTransactionTypeID,
		fkUserID: "usr-0001",
		...(Notes ? { Notes } : {}),
		...(DateCleared ? { DateCleared } : {}),
		ynDeleted,
	}),
);
