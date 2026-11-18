export interface DocumentType {
	id: string;
	DocumentType: string;
	SystemCode?: DocumentTypeSystemCode;
	ynIsActive: boolean;
	ynDeleted: boolean;
}

export type DocumentTypeInput = Omit<DocumentType, "id">;

export const DocumentTypeSystemCodeValues = ["other"] as const;
export type DocumentTypeSystemCode =
	(typeof DocumentTypeSystemCodeValues)[number];
export const DocumentTypeSystemCodeLabels: Record<
	DocumentTypeSystemCode,
	string
> = {
	other: "OTHER",
};
