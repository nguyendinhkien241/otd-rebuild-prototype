export const DisclosurePdfTicketPrintedTicketPartValues = [
	"part1",
	"part3",
	"mto",
	"appeal",
	"reopening",
	"quebec",
	"usa",
	"criminal",
	"other",
] as const;
export type DisclosurePdfTicketPrintedTicketPart =
	(typeof DisclosurePdfTicketPrintedTicketPartValues)[number];
export const DisclosurePdfTicketPrintedTicketPartLabels: Record<
	DisclosurePdfTicketPrintedTicketPart,
	string
> = {
	part1: "Part1",
	part3: "Part3",
	mto: "MTO",
	appeal: "Appeal",
	reopening: "Reopening",
	quebec: "Quebec",
	usa: "USA",
	criminal: "Criminal",
	other: "Other",
};

export interface DisclosurePdfTicket {
	id: string;
	fkDisclosurePdfID: string;
	fkTicketID: string;
	fkOfficeID: string;
	PrintedTicketPart: DisclosurePdfTicketPrintedTicketPart;
	fkOfficerID: string;
	OfficerLastName: string;
	OfficerBadgeNumber?: string;
	OfficerDivisionNumber: string;
	AppearanceDate: string;
	AppearanceTime: string;
	AppearanceRoom?: string;
	OffencePOT: string;
	OffenceDate: string;
	fkOffenseWordingID: string;
}

export type DisclosurePdfTicketInput = Omit<DisclosurePdfTicket, "id">;
