export interface SnapShot {
	id: string;
	fkTicketID?: string;
	FileName: number;
	FileNameFull: string;
	ReportName: string;
	ReportCode?: string;
	DateCreated: string;
	TimeCreated: string;
	ynIsPDF: boolean;
	ynArchived?: boolean;
	fkUserID: string;
	fkDocumentTypeID?: string;
	ynDeleted: boolean;
}

export type SnapShotInput = Omit<SnapShot, "id">;
