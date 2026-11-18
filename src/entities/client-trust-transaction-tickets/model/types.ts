export interface ClientTrustTransactionTickets {
	id: string;
	fkClientTrustTransactionID: string;
	fkTicketID: string;
	Amount: number;
}

export type ClientTrustTransactionTicketsInput = Omit<
	ClientTrustTransactionTickets,
	"id"
>;
