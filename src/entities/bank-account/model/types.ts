export interface BankAccount {
	id: string;
	AccountName: string;
	BankName: string;
	AccountHolder?: string;
	AccountNumber: string;
	fkBankTypeID: string;
	StartingBalance: number;
	DateTimeStamp?: string;
	ynIsActive: boolean;
	ynDeleted: boolean;
}

export type BankAccountInput = Omit<BankAccount, "id">;
