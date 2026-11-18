export interface TicketType {
	id: string;
	Description: string;
	SystemCode?: TicketTypeSystemCode;
	ynIsActive: boolean;
	ynDeleted: boolean;
}

export type TicketTypeInput = Omit<TicketType, "id">;

export const TicketTypeSystemCodeValues = ["er", "f-a", "s-d"] as const;
export type TicketTypeSystemCode = (typeof TicketTypeSystemCodeValues)[number];
export const TicketTypeSystemCodeLabels: Record<TicketTypeSystemCode, string> =
	{
		er: "ER",
		"f-a": "F/A",
		"s-d": "S/D",
	};
