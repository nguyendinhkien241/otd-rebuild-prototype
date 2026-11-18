import type { OffenseSectionAct } from "./model/types";

export const mockOffenseSectionActs: OffenseSectionAct[] = [
	{
		id: "osa-0001",
		ActName: "Highway Traffic Act",
		ynIsActive: true,
		ynDeleted: false,
	},
	{
		id: "osa-0002",
		ActName: "Compulsory Automobile Insurance Act",
		ynIsActive: true,
		ynDeleted: false,
	},
	{
		id: "osa-0003",
		ActName: "Provincial Offences Act",
		ynIsActive: true,
		ynDeleted: false,
	},
	{
		id: "osa-0004",
		ActName: "Dangerous Goods Transportation Act",
		ynIsActive: false,
		ynDeleted: false,
	},
	{
		id: "osa-0005",
		ActName: "Test Act",
		ynIsActive: false,
		ynDeleted: true,
	},
];
