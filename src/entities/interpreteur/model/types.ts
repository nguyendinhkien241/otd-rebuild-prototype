export interface Interpreteur {
	id: string;
	Language: string;
	ynIsActive: boolean;
	ynDeleted: boolean;
}

export type InterpreteurInput = Omit<Interpreteur, "id">;
