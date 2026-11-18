export interface ConflictCheck {
	id: string;
	fkClientID: string;
	DateOfCheck: string;
	ResultsOfCheck: string;
}

export type ConflictCheckInput = Omit<ConflictCheck, "id">;
