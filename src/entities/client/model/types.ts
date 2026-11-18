export interface Client {
	id: string;
	IntakeDate: string;
	FirstName?: string;
	Lastname: string;
	ynBusiness: boolean;
	Birthday?: string;
	DriversLicence?: string;
	fkLicenceTypeID?: string;
	fkGenderID?: string;
	Occupation?: string;
	Address?: string;
	City?: string;
	Prov?: string;
	Postal?: string;
	homephone?: string;
	businessphone?: string;
	Ext?: string;
	Cell?: string;
	Fax?: string;
	Email?: string;
	fkContactMethod?: string;
	AltBilling?: string;
	Notes?: string;
	CVORNumber?: string;
	AuthorizedRelationship?: string;
	AuthorizedPhone?: string;
	AuthorizedEmail?: string;
	fkSourceID?: string;
	fkLanguageID?: string;
	fkCompanyID?: string;
	kBillingCompanyID?: string;
	ClientImageFile?: string;
	ynDeleted: boolean;
}

export type ClientInput = Omit<Client, "id">;
