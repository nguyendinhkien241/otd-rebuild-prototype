export interface PaymentCost {
	id: string;
	fkPaymentID: string;
	fkCostID: string;
	PreviousBalance: number;
	PaymentOrder: number;
	AmountPaid: number;
	NewBalance: number;
}

export type PaymentCostInput = Omit<PaymentCost, "id">;
