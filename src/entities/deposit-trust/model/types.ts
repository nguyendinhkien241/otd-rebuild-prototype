export const DepositTrustDepositKindValues = [
	"trust-cash-cheque",
	"trust-card-debit",
	"trust-etransfer",
] as const;
export type DepositTrustDepositKind =
	(typeof DepositTrustDepositKindValues)[number];
export const DepositTrustDepositKindLabels: Record<
	DepositTrustDepositKind,
	string
> = {
	"trust-cash-cheque": "Cash/Cheque",
	"trust-card-debit": "Card/Debit",
	"trust-etransfer": "E-transfer",
};

export interface DepositTrust {
	id: string;
	DepositNumber: number;
	DepositKind: DepositTrustDepositKind;
	fkOfficeID: string;
	fkBankAccountID: string;
	Date: string;
	DateRecorded: string;
	CashAmount: number;
	ChequeAmount: number;
	VisaAmount: number;
	McAmount: number;
	AmexAmount: number;
	DebitAmount: number;
	OtherAmount: number;
	CoinAmt: number;
	Num5: number;
	Num10: number;
	Num20: number;
	Num50: number;
	Num100: number;
	ReconciledDate?: string;
	fkSnapshotID: string;
	fkUserID: string;
}

export type DepositTrustInput = Omit<DepositTrust, "id">;
