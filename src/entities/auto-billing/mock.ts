import type { AutoBilling } from "./model/types";

// abl-0002 points to bli-0012, which was deactivated afterwards (still used - BR-BIL-18).
export const mockAutoBillings: AutoBilling[] = [
	{
		id: "abl-0001",
		fkAutoBillingActionID: "aba-0001",
		fkBillableItemID: "bli-0011",
	},
	{
		id: "abl-0002",
		fkAutoBillingActionID: "aba-0002",
		fkBillableItemID: "bli-0012",
	},
	{
		id: "abl-0003",
		fkAutoBillingActionID: "aba-0003",
		fkBillableItemID: "bli-0013",
	},
];
