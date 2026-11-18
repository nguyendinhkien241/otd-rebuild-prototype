export interface OffenseWording {
	id: string;
	fkOffenseID: string;
	Description: string;
	ynIsActive: boolean;
	ynDeleted: boolean;
}

export type OffenseWordingInput = Omit<OffenseWording, "id">;
