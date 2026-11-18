export interface AdditionalDisclosureItem {
	id: string;
	ShortForm?: string;
	Description: string;
	ynUsed: boolean;
	ynActive: boolean;
	ynDeleted: boolean;
	DeleteReason?: string;
	fkDeletedByUserID?: string;
	DateDeleted?: string;
}

export type AdditionalDisclosureItemInput = Omit<
	AdditionalDisclosureItem,
	"id"
>;
