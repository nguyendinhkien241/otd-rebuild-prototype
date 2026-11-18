export interface BillableItem {
	id: string;
	Description: string;
	FlatRate: number;
	DetailedDescription?: string;
	ynPreLicence?: boolean;
	ynActive: boolean;
	ynDeleted: boolean;
}

export type BillableItemInput = Omit<BillableItem, "id">;
