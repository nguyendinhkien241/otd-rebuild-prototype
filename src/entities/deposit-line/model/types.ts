export interface DepositLine {
	id: string;
	fkDepositID: string;
	PaymentID: string;
	fkPaymentTypeID: string;
	Amount: number;
	Client: string;
	ChequeType?: string;
	Notes?: string;
}

export type DepositLineInput = Omit<DepositLine, "id">;
