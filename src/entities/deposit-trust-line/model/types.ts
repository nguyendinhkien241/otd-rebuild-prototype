export interface DepositTrustLine {
	id: string;
	fkDepositTrustID: string;
	fkClientTrustTransactionID: string;
	fkPaymentTypeID: string;
	Amount: number;
	Client: string;
	Notes?: string;
}

export type DepositTrustLineInput = Omit<DepositTrustLine, "id">;
