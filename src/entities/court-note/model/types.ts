export interface CourtNote {
	id: string;
	fkCourtID: string;
	NoteText: string;
	fkUserID: string;
	DateEntered: string;
	ynDeleted: boolean;
}

export type CourtNoteInput = Omit<CourtNote, "id">;
