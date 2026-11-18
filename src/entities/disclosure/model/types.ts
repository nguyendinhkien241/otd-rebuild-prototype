export interface Disclosure {
	id: string;
	fkClientID: string;
	fkTicketFileNumberID: string;
	ynAdditional: boolean;
	FaxArea?: string;
	FaxNum?: string;
	AdditionalText?: string;
	DateRequested?: string;
	DateCreated: string;
	fkCreatedByUserID: string;
	LastEditedAt: string;
	ynDeleted: boolean;
	DeleteReason?: string;
	fkDeletedByUserID?: string;
	DateDeleted?: string;
}

export type DisclosureInput = Omit<Disclosure, "id">;
