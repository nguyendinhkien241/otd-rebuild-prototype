export interface AutoBilling {
	id: string;
	fkAutoBillingActionID: string;
	fkBillableItemID: string;
}

export type AutoBillingInput = Omit<AutoBilling, "id">;
