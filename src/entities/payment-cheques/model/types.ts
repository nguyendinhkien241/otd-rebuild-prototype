export interface PaymentCheques {
	id: string;
	fkDepositID: string;
	Descriptions: string;
	Amount: number;
	ClientName?: string;
	fkPaymentTypeID: string;
	fkClientTrustTransferID?: string;
	ynVoid: boolean;
	VoidReason?: string;
	VoidDate?: string;
}

export type PaymentChequesInput = Omit<PaymentCheques, "id">;
