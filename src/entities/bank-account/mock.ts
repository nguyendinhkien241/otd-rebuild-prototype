import type { BankAccount } from "./model/types";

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

// Cut-off date (BR-BNK-05: the first month to reconcile is the month holding it; D-BNK-20: use day 1).
// bka-0003 and bka-0004: cut-off on day 1 of M-4, which is also their first closed month.
// fkBankTypeID: bkt-0001 = general, bkt-0002 = trust.
export const mockBankAccounts: BankAccount[] = [
	{
		id: "bka-0001",
		AccountName: "OTD General",
		BankName: "Royal Maple Bank",
		AccountHolder: "OTD Paralegal Services Inc.",
		AccountNumber: "10025-004-5581472",
		fkBankTypeID: "bkt-0001",
		StartingBalance: 12500,
		ynIsActive: true,
		ynDeleted: false,
	},
	{
		id: "bka-0002",
		AccountName: "OTD General - Card Settlements",
		BankName: "Royal Maple Bank",
		AccountHolder: "OTD Paralegal Services Inc.",
		AccountNumber: "10025-004-5581480",
		fkBankTypeID: "bkt-0001",
		StartingBalance: -350.25,
		ynIsActive: true,
		ynDeleted: false,
	},
	{
		id: "bka-0003",
		AccountName: "OTD Trust - Main",
		BankName: "Royal Maple Bank",
		AccountHolder: "OTD Paralegal Services Inc. in Trust",
		AccountNumber: "10025-006-7710934",
		fkBankTypeID: "bkt-0002",
		StartingBalance: 0,
		DateTimeStamp: mo(-4, 1),
		ynIsActive: true,
		ynDeleted: false,
	},
	{
		id: "bka-0004",
		AccountName: "OTD Trust - Card",
		BankName: "Royal Maple Bank",
		AccountHolder: "OTD Paralegal Services Inc. in Trust",
		AccountNumber: "10025-006-7710942",
		fkBankTypeID: "bkt-0002",
		StartingBalance: 0,
		DateTimeStamp: mo(-4, 1),
		ynIsActive: true,
		ynDeleted: false,
	},
	{
		id: "bka-0005",
		AccountName: "OTD Trust - Mississauga",
		BankName: "Northern Credit Union",
		AccountHolder: "OTD Paralegal Services Inc. in Trust",
		AccountNumber: "55012-3381-09",
		fkBankTypeID: "bkt-0002",
		StartingBalance: 0,
		DateTimeStamp: d(-90),
		ynIsActive: true,
		ynDeleted: false,
	},
	{
		id: "bka-0006",
		AccountName: "OTD Trust - Oshawa",
		BankName: "Northern Credit Union",
		AccountHolder: "OTD Paralegal Services Inc. in Trust",
		AccountNumber: "55012-3381-17",
		fkBankTypeID: "bkt-0002",
		StartingBalance: 0,
		DateTimeStamp: d(-90),
		ynIsActive: true,
		ynDeleted: false,
	},
	{
		// Bank-reconciliation cut-off flow: no cut-off date yet, so the date can be entered.
		id: "bka-0007",
		AccountName: "OTD Trust - Reconciliation A",
		BankName: "Harbour Trust Bank",
		AccountHolder: "OTD Paralegal Services Inc. in Trust",
		AccountNumber: "7741-220-3015",
		fkBankTypeID: "bkt-0002",
		StartingBalance: 0,
		ynIsActive: true,
		ynDeleted: false,
	},
	{
		// Bank-reconciliation cut-off flow: cut-off date already set.
		id: "bka-0008",
		AccountName: "OTD Trust - Reconciliation B",
		BankName: "Harbour Trust Bank",
		AccountHolder: "OTD Paralegal Services Inc. in Trust",
		AccountNumber: "7741-220-3023",
		fkBankTypeID: "bkt-0002",
		StartingBalance: 0,
		DateTimeStamp: d(-45),
		ynIsActive: true,
		ynDeleted: false,
	},
	{
		id: "bka-0009",
		AccountName: "OTD General - Old (closed)",
		BankName: "First Lakeshore Bank",
		AccountNumber: "30091-228-1190",
		fkBankTypeID: "bkt-0001",
		StartingBalance: 0,
		ynIsActive: false,
		ynDeleted: false,
	},
	{
		id: "bka-0010",
		AccountName: "Test Account",
		BankName: "Test Bank",
		AccountNumber: "0000-000-0000",
		fkBankTypeID: "bkt-0001",
		StartingBalance: 0,
		ynIsActive: false,
		ynDeleted: true,
	},
];
