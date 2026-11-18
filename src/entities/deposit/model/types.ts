export const DepositDepositKindValues = [
	"cash-cheque",
	"card-debit",
	"e-transfer",
] as const;
export type DepositDepositKind = (typeof DepositDepositKindValues)[number];
export const DepositDepositKindLabels: Record<DepositDepositKind, string> = {
	"cash-cheque": "Cash/Cheque",
	"card-debit": "Card/Debit",
	"e-transfer": "E-transfer",
};

export interface Deposit {
	id: string;
	DepositNumber: number;
	DepositKind: DepositDepositKind;
	fkBankAccountID: string;
	fkOfficeID: string;
	Date: string;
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
	fkSnapshotID: string;
}

export type DepositInput = Omit<Deposit, "id">;
