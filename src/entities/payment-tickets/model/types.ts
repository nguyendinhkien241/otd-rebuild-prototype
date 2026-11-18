export interface PaymentTickets {
	id: string;
	fkPaymentID: string;
	fkTicketID: string;
}

export type PaymentTicketsInput = Omit<PaymentTickets, "id">;
