export const TicketTicketPartValues = [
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
export type TicketTicketPart = (typeof TicketTicketPartValues)[number];
export const TicketTicketPartLabels: Record<TicketTicketPart, string> = {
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

export interface Ticket {
	id: string;
	fkClientID: string;
	fkTicketFileNumberID: string;
	CustomerTicketNumber: number;
	POT: string;
	TicketPart: TicketTicketPart;
	fkOfficeLocationID: string;
	fkSourceID?: string;
	Intake: string;
	ynDeleted: boolean;
	fkOffenseSectionID?: string;
	fkOffenseWordingID?: string;
	SpeedingGoing?: string;
	SpeedingInA?: string;
	WeightOver?: number;
	fkProbationID?: string;
	Disposition?: string;
	DispositionNotes?: string;
	DateDispositionEntered?: string;
	fkGuiltyOffenseSectionID?: string;
	fkGuiltyOffenseWordingID?: string;
	GuiltySpeedingGoing?: string;
	GuiltySpeedingInA?: string;
	GuiltyWeightOver?: number;
	SetFine?: number;
	HePays?: number;
	VictimFineSurcharge?: number;
	WePay?: number;
	DateFinePaid?: string;
	Terms?: string;
	fkAgentID?: string;
	ReferralAmountToPay?: number;
	ynDisclosureRequested?: boolean;
	DateDisclosureRequested?: string;
	DateDisclosureReceived?: string;
	DateDisclosureReady?: string;
	DateDisclosureReviewed?: string;
	fkDisclosureID?: string;
	AutoDisc?: boolean;
	Notes?: string;
	Updates?: string;
	fkTaxRateID: string;
}

export type TicketInput = Omit<Ticket, "id">;
