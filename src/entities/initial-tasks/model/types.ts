export const InitialTasksTicketTypeValues = [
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
export type InitialTasksTicketType =
	(typeof InitialTasksTicketTypeValues)[number];
export const InitialTasksTicketTypeLabels: Record<
	InitialTasksTicketType,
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

export interface InitialTasks {
	id: string;
	TicketType: InitialTasksTicketType;
	TaskDescription: string;
	NumberDays: number;
	ynDeleted: boolean;
}

export type InitialTasksInput = Omit<InitialTasks, "id">;
