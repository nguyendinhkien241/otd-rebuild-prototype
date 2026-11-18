export interface Witness {
	id: string;
	fkTicketID: string;
	DateEntered?: string;
	FirstName?: string;
	Lastname?: string;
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
	DriversLicence?: string;
	Notes?: string;
}

export type WitnessInput = Omit<Witness, "id">;
