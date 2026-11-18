export interface BankAccountReconciled {
	id: string;
	fkBankAccountID: string;
	DateReconciledFrom: string;
	DateReconciledTo: string;
	BalanceOnStatement: number;
	OutstandingCheques: number;
	OutstandingDeposits: number;
	BankErrors: number;
	ReconciledBalance: number;
	TrustLiabilities: number;
	fkSnapshotReconcileID?: string;
	fkSnapshotOutstandingID?: string;
}

export type BankAccountReconciledInput = Omit<BankAccountReconciled, "id">;
