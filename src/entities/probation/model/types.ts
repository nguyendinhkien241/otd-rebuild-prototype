export interface Probation {
	id: string;
	ProbationDesc: string;
	ynIsActive: boolean;
	ynDeleted: boolean;
}

export type ProbationInput = Omit<Probation, "id">;
