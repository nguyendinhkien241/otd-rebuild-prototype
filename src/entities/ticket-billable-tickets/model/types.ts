export interface TicketBillableTickets {
	id: string;
	fkTicketBillableID: string;
	fkTicketID: string;
}

export type TicketBillableTicketsInput = Omit<TicketBillableTickets, "id">;
