export const BankTransactionTypeNameValues = [
	"Adjustment",
	"Opening outstanding cheque",
	"Opening outstanding deposit",
] as const;
export type BankTransactionTypeName =
	(typeof BankTransactionTypeNameValues)[number];

export interface BankTransactionType {
	id: string;
	BankTransactionType: BankTransactionTypeName;
}

export type BankTransactionTypeInput = Omit<BankTransactionType, "id">;
