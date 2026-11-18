export interface LicenceType {
	id: string;
	Description: string;
	ynIsActive: boolean;
	ynDeleted: boolean;
}

export type LicenceTypeInput = Omit<LicenceType, "id">;
