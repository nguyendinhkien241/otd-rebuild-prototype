export const DisclosureTicketsLineStatusValues = [
	"NotSent",
	"Sent",
	"Cancelled",
] as const;
export type DisclosureTicketsLineStatus =
	(typeof DisclosureTicketsLineStatusValues)[number];
export const DisclosureTicketsLineStatusLabels: Record<
	DisclosureTicketsLineStatus,
	string
> = {
	NotSent: "Not sent",
	Sent: "Sent",
	Cancelled: "Cancelled",
};

export interface DisclosureTickets {
	id: string;
	fkDisclosureID: string;
	fkTicketID: string;
	SortOrder: number;
	LineStatus: DisclosureTicketsLineStatus;
	CancelReason?: string;
	fkCancelledByUserID?: string;
	DateCancelled?: string;
	DateRequested?: string;
	DateReceived?: string;
	DateReviewed?: string;
}

export type DisclosureTicketsInput = Omit<DisclosureTickets, "id">;
