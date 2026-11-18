export interface CaseTask {
	id: string;
	fkTicketID: string;
	TaskDescription: string;
	DateEntered: string;
	DateDue?: string;
	TimeDue?: string;
	ReminderDate?: string;
	DateCompleted?: string;
	TimeCompleted?: string;
	fkUserID?: string;
	fkUserToID?: string;
	CaseNotes?: string;
	ynShowOnCaseHistory: boolean;
	ynDeleted: boolean;
}

export type CaseTaskInput = Omit<CaseTask, "id">;
