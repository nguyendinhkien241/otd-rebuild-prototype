export interface PaymentBillable {
	id: string;
	fkPaymentID: string;
	fkBillableID: string;
	PreviousBalance: number;
	PaymentOrder: number;
	AmountPaid: number;
	NewBalance: number;
}

export type PaymentBillableInput = Omit<PaymentBillable, "id">;
