export interface ConflictCheckWitness {
	id: string;
	fkWitnessID?: string;
	WitnessName: string;
	DateOfCheck: string;
	ResultsOfCheck: string;
	fkUserID: string;
}

export type ConflictCheckWitnessInput = Omit<ConflictCheckWitness, "id">;
