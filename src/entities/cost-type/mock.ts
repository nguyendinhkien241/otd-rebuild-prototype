import type { CostType } from "./model/types";

// cst-0002 and cst-0004 are tax exempt (costs of these types default to the `exempt` tax); cst-0007 inactive; cst-0008 soft-deleted.
export const mockCostTypes: CostType[] = [
	{
		id: "cst-0001",
		Description: "Photocopies",
		ynTaxExempt: false,
		ynActive: true,
		ynDeleted: false,
	},
	{
		id: "cst-0002",
		Description: "Court filing fee",
		ynTaxExempt: true,
		ynActive: true,
		ynDeleted: false,
	},
	{
		id: "cst-0003",
		Description: "Courier",
		ynTaxExempt: false,
		ynActive: true,
		ynDeleted: false,
	},
	{
		id: "cst-0004",
		Description: "Crown disclosure fee",
		ynTaxExempt: true,
		ynActive: true,
		ynDeleted: false,
	},
	{
		id: "cst-0005",
		Description: "Transcript",
		ynTaxExempt: false,
		ynActive: true,
		ynDeleted: false,
	},
	{
		id: "cst-0006",
		Description: "Mileage and parking",
		ynTaxExempt: false,
		ynActive: true,
		ynDeleted: false,
	},
	{
		id: "cst-0007",
		Description: "Process server",
		ynTaxExempt: false,
		ynActive: false,
		ynDeleted: false,
	},
	{
		id: "cst-0008",
		Description: "Old expense type",
		ynTaxExempt: false,
		ynActive: false,
		ynDeleted: true,
	},
];
