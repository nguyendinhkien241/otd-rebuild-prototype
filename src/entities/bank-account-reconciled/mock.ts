import type { BankAccountReconciled } from "./model/types";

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

// Closed months of the trust accounts bka-0003 and bka-0004: the three calendar months before last month.
// Last month and this month stay open. Every figure is derived from the trust ledger of the mock:
//   TrustLiabilities = sum of ticket trust balances up to the month end;
//   OutstandingCheques = disbursements not cleared by the month end (+ opening cheque bka-0003 #3399);
//   OutstandingDeposits = receipts not on a reconciled deposit by the month end;
//   BankErrors = Adjustment rows of the month; BalanceOnStatement = TrustLiabilities + cheques - deposits - errors.
// bar-0006 has no saved reports yet (Regenerate Report is enabled).
export const mockBankAccountReconcileds: BankAccountReconciled[] = [
	{
		id: "bar-0001",
		fkBankAccountID: "bka-0003",
		DateReconciledFrom: mo(-4, 1),
		DateReconciledTo: mo(-4, 31),
		BalanceOnStatement: 1030,
		OutstandingCheques: 80,
		OutstandingDeposits: 0,
		BankErrors: 0,
		ReconciledBalance: 950,
		TrustLiabilities: 950,
		fkSnapshotReconcileID: "snp-0259",
		fkSnapshotOutstandingID: "snp-0260",
	},
	{
		id: "bar-0002",
		fkBankAccountID: "bka-0004",
		DateReconciledFrom: mo(-4, 1),
		DateReconciledTo: mo(-4, 31),
		BalanceOnStatement: 5,
		OutstandingCheques: 0,
		OutstandingDeposits: 0,
		BankErrors: -5,
		ReconciledBalance: 0,
		TrustLiabilities: 0,
		fkSnapshotReconcileID: "snp-0261",
		fkSnapshotOutstandingID: "snp-0262",
	},
	{
		id: "bar-0003",
		fkBankAccountID: "bka-0003",
		DateReconciledFrom: mo(-3, 1),
		DateReconciledTo: mo(-3, 31),
		BalanceOnStatement: 1467.5,
		OutstandingCheques: 180,
		OutstandingDeposits: 500,
		BankErrors: 12.5,
		ReconciledBalance: 1800,
		TrustLiabilities: 1800,
		fkSnapshotReconcileID: "snp-0263",
		fkSnapshotOutstandingID: "snp-0264",
	},
	{
		id: "bar-0004",
		fkBankAccountID: "bka-0004",
		DateReconciledFrom: mo(-3, 1),
		DateReconciledTo: mo(-3, 31),
		BalanceOnStatement: 708.4,
		OutstandingCheques: 0,
		OutstandingDeposits: 0,
		BankErrors: -8.4,
		ReconciledBalance: 700,
		TrustLiabilities: 700,
		fkSnapshotReconcileID: "snp-0265",
		fkSnapshotOutstandingID: "snp-0266",
	},
	{
		id: "bar-0005",
		fkBankAccountID: "bka-0003",
		DateReconciledFrom: mo(-2, 1),
		DateReconciledTo: mo(-2, 31),
		BalanceOnStatement: 2283.25,
		OutstandingCheques: 80,
		OutstandingDeposits: 1500,
		BankErrors: -3.75,
		ReconciledBalance: 3699.5,
		TrustLiabilities: 3699.5,
		fkSnapshotReconcileID: "snp-0267",
		fkSnapshotOutstandingID: "snp-0268",
	},
	{
		id: "bar-0006",
		fkBankAccountID: "bka-0004",
		DateReconciledFrom: mo(-2, 1),
		DateReconciledTo: mo(-2, 31),
		BalanceOnStatement: 700,
		OutstandingCheques: 0,
		OutstandingDeposits: 0,
		BankErrors: 0,
		ReconciledBalance: 700,
		TrustLiabilities: 700,
	},
];
