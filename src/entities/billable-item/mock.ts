import type { BillableItem } from "./model/types";

// bli-0001..0006 are referenced by CaseTaskDescription.fkBillableDescriptionID (descriptions match the task text).
// bli-0011..0013 are the court-appearance fees used by AutoBilling; bli-0012 is inactive but still used (BR-BIL-18).
// bli-0014 has FlatRate 0 (auto-bill creates no line); bli-0015 inactive; bli-0016 soft-deleted (never used).
export const mockBillableItems: BillableItem[] = [
	{
		id: "bli-0001",
		Description: "Request disclosure",
		FlatRate: 85,
		ynActive: true,
		ynDeleted: false,
	},
	{
		id: "bli-0002",
		Description: "File notice of intention to appear",
		FlatRate: 65,
		ynActive: true,
		ynDeleted: false,
	},
	{
		id: "bli-0003",
		Description: "Prepare Form 3",
		FlatRate: 150,
		DetailedDescription:
			"Form 3 - Notice of Intention to Appear (trial request)",
		ynActive: true,
		ynDeleted: false,
	},
	{
		id: "bli-0004",
		Description: "Prepare trial brief",
		FlatRate: 250,
		ynActive: true,
		ynDeleted: false,
	},
	{
		id: "bli-0005",
		Description: "File motion to extend",
		FlatRate: 180,
		ynActive: true,
		ynDeleted: false,
	},
	{
		id: "bli-0006",
		Description: "Prepare appeal materials",
		FlatRate: 300,
		ynActive: true,
		ynDeleted: false,
	},
	{
		id: "bli-0007",
		Description: "Part 3 defence - preparation",
		FlatRate: 600,
		ynActive: true,
		ynDeleted: false,
	},
	{
		id: "bli-0008",
		Description: "Court appearance - trial",
		FlatRate: 450,
		ynActive: true,
		ynDeleted: false,
	},
	{
		id: "bli-0009",
		Description: "Client consultation",
		FlatRate: 100,
		ynActive: true,
		ynDeleted: false,
	},
	{
		id: "bli-0010",
		Description: "Review disclosure",
		FlatRate: 100,
		ynActive: true,
		ynDeleted: false,
	},
	{
		id: "bli-0011",
		Description: "Court Appearance (Early Resolution)",
		FlatRate: 225,
		ynActive: true,
		ynDeleted: false,
	},
	{
		id: "bli-0012",
		Description: "Court Appearance (Adjournment)",
		FlatRate: 150,
		ynActive: false,
		ynDeleted: false,
	},
	{
		id: "bli-0013",
		Description: "Court Appearance (Set date)",
		FlatRate: 120,
		ynActive: true,
		ynDeleted: false,
	},
	{
		id: "bli-0014",
		Description: "Letter writing",
		FlatRate: 0,
		ynActive: true,
		ynDeleted: false,
	},
	{
		id: "bli-0015",
		Description: "Document courier",
		FlatRate: 35,
		ynPreLicence: true,
		ynActive: false,
		ynDeleted: false,
	},
	{
		id: "bli-0016",
		Description: "Old fee schedule item",
		FlatRate: 40,
		ynActive: false,
		ynDeleted: true,
	},
];
