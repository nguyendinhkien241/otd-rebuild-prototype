export interface BankTransaction {
	id: string;
	DateTimeStamp: string;
	fkBankAccountID: string;
	Date: string;
	DebitAmount: number;
	CreditAmount: number;
	ChequeNumber?: string;
	fkBankTransactionTypeID: string;
	fkUserID: string;
	Notes?: string;
	DateCleared?: string;
	ynDeleted: boolean;
}

export type BankTransactionInput = Omit<BankTransaction, "id">;
