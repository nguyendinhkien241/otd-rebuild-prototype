export interface Office {
	id: string;
	OfficeName: string;
	ShortForm?: string;
	Address1: string;
	Address2?: string;
	City: string;
	Province: string;
	PostalCode: string;
	Phone?: string;
	Fax?: string;
	Email?: string;
	ynIsActive: boolean;
	ynDeleted: boolean;
}

export type OfficeInput = Omit<Office, "id">;
