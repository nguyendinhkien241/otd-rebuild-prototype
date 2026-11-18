export interface CaseTaskDescription {
	id: string;
	CaseTaskDescription: string;
	fkBillableDescriptionID?: string;
	fkDefaultUserID?: string;
	ynActive: boolean;
	ynDeleted: boolean;
}

export type CaseTaskDescriptionInput = Omit<CaseTaskDescription, "id">;
