export interface SubPayment {
	id: string;
	fkTicketID: string;
	fkAgentID: string;
	Amount: number;
	DatePaid?: string;
	ChequeNumber?: string;
	ynVoid: boolean;
	VoidReason?: string;
	fkVoidUserID?: string;
	VoidDate?: string;
	ynDeleted: boolean;
}

export type SubPaymentInput = Omit<SubPayment, "id">;
