import type { TaxRate } from "./model/types";

export const mockTaxRates: TaxRate[] = [
	{
		id: "tax-0001",
		TaxRateName: "HST 13%",
		TaxRate: 13,
		DateEffective: "2010-07-01",
		ynIsActive: true,
		ynDeleted: false,
	},
	{
		id: "tax-0002",
		TaxRateName: "Exempt",
		TaxRate: 0,
		DateEffective: "1900-01-01",
		SystemCode: "exempt",
		ynIsActive: true,
		ynDeleted: false,
	},
	{
		id: "tax-0003",
		TaxRateName: "Mixed",
		TaxRate: 0,
		DateEffective: "1900-01-01",
		SystemCode: "mixed",
		ynIsActive: true,
		ynDeleted: false,
	},
	{
		// Superseded rate: deactivated, still selectable for records dated in its period.
		id: "tax-0004",
		TaxRateName: "GST 5%",
		TaxRate: 5,
		DateEffective: "2008-01-01",
		ynIsActive: false,
		ynDeleted: false,
	},
	{
		id: "tax-0005",
		TaxRateName: "Test rate",
		TaxRate: 1,
		DateEffective: "2020-01-01",
		ynIsActive: false,
		ynDeleted: true,
	},
];
