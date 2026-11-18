export interface ClientDocuments {
	id: string;
	fkClientID: string;
	fkDocumentTypeID: string;
	ReportName: string;
	FileName: string;
	FileNameFull: string;
	DateCreated: string;
	TimeCreated: string;
	fkUploadedByUserID: string;
	DateTimeUploaded: string;
	ynDeleted: boolean;
}

export type ClientDocumentsInput = Omit<ClientDocuments, "id">;
