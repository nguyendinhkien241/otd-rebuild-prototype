export interface ReportHistory {
	id: string;
	fkTicketID: string;
	Date: string;
	ReportName: string;
	ynFaxed?: boolean;
	User?: string;
	Username?: string;
	Notes?: string;
	ynDeleted: boolean;
}

export type ReportHistoryInput = Omit<ReportHistory, "id">;
