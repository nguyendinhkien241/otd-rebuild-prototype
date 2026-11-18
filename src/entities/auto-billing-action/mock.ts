import type { AutoBillingAction } from "./model/types";

// One seed row per code of CAT-APPEARANCEFEE-CODE.
export const mockAutoBillingActions: AutoBillingAction[] = [
	{
		id: "aba-0001",
		Description: "Court Appearance (Early Resolution)",
		SystemCode: "early-resolution",
	},
	{
		id: "aba-0002",
		Description: "Court Appearance (Adjournment)",
		SystemCode: "adjournment",
	},
	{
		id: "aba-0003",
		Description: "Court Appearance (Set date)",
		SystemCode: "set-date",
	},
];
