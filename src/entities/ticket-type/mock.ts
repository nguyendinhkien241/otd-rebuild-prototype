import type { TicketType } from "./model/types";

export const mockTicketTypes: TicketType[] = [
	{
		id: "tty-0001",
		Description: "ER",
		SystemCode: "er",
		ynIsActive: true,
		ynDeleted: false,
	},
	{
		id: "tty-0002",
		Description: "F/A",
		SystemCode: "f-a",
		ynIsActive: true,
		ynDeleted: false,
	},
	{
		id: "tty-0003",
		Description: "S/D",
		SystemCode: "s-d",
		ynIsActive: true,
		ynDeleted: false,
	},
	{
		id: "tty-0004",
		Description: "Trial",
		ynIsActive: true,
		ynDeleted: false,
	},
	{
		id: "tty-0005",
		Description: "Pre-Trial",
		ynIsActive: true,
		ynDeleted: false,
	},
	{
		id: "tty-0006",
		Description: "Appeal Hearing",
		ynIsActive: false,
		ynDeleted: false,
	},
	{
		id: "tty-0007",
		Description: "Test Type",
		ynIsActive: false,
		ynDeleted: true,
	},
];
