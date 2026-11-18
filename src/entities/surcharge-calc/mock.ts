import type { SurchargeCalc } from "./model/types";

export const mockSurchargeCalcs: SurchargeCalc[] = [
	{
		id: "scc-0001",
		LowerRange: 0,
		UpperRange: 50,
		SetAmount: 10,
		ynIsActive: true,
		ynDeleted: false,
	},
	{
		id: "scc-0002",
		LowerRange: 50.01,
		UpperRange: 100,
		SetAmount: 15,
		ynIsActive: true,
		ynDeleted: false,
	},
	{
		id: "scc-0003",
		LowerRange: 100.01,
		UpperRange: 150,
		SetAmount: 20,
		ynIsActive: true,
		ynDeleted: false,
	},
	{
		id: "scc-0004",
		LowerRange: 150.01,
		UpperRange: 200,
		SetAmount: 25,
		ynIsActive: true,
		ynDeleted: false,
	},
	{
		// Ends at 249.99 and the next tier starts at 250.01: a fine of exactly 250.00
		// falls in the gap, so only court costs apply (EC-FIRM-03).
		id: "scc-0005",
		LowerRange: 200.01,
		UpperRange: 249.99,
		SetAmount: 50,
		ynIsActive: true,
		ynDeleted: false,
	},
	{
		id: "scc-0006",
		LowerRange: 250.01,
		UpperRange: 1000,
		PercentAmount: 20,
		ynIsActive: true,
		ynDeleted: false,
	},
	{
		// Open-ended top tier (UpperRange empty = no upper limit).
		id: "scc-0007",
		LowerRange: 1000.01,
		PercentAmount: 25,
		ynIsActive: true,
		ynDeleted: false,
	},
	{
		// Superseded tier, deactivated: ignored by the calculation and the overlap check.
		id: "scc-0008",
		LowerRange: 0,
		UpperRange: 1000,
		PercentAmount: 15,
		ynIsActive: false,
		ynDeleted: false,
	},
	{
		id: "scc-0009",
		LowerRange: 5000,
		UpperRange: 6000,
		SetAmount: 0,
		ynIsActive: false,
		ynDeleted: true,
	},
];
