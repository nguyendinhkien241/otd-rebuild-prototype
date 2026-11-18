export interface SavedLetter {
	id: string;
	fkTicketID: string;
	fkClientID: string;
	DateTimeStamp: string;
	ReportType: string;
	LetterBody: string;
	fkUserID: string;
}

export type SavedLetterInput = Omit<SavedLetter, "id">;
