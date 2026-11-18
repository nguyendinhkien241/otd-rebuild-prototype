export interface Prosecutor {
	id: string;
	Description: string;
	ynIsActive: boolean;
	ynDeleted: boolean;
}

export type ProsecutorInput = Omit<Prosecutor, "id">;
