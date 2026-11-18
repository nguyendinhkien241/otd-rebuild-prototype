export interface CourtHistory {
	id: string;
	fkTicketFileNumberID: string;
	CourtDate: string;
	Time?: string;
	Room?: string;
	Type?: string;
	ynClientAttend?: boolean;
	fkAgentAppearingID?: string;
	NOTES?: string;
}

export type CourtHistoryInput = Omit<CourtHistory, "id">;
