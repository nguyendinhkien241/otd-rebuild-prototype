export interface LetterTemplate {
	id: string;
	ReportType: string;
	TemplateBody: string;
	DateModified: string;
	fkUserID: string;
}

export type LetterTemplateInput = Omit<LetterTemplate, "id">;
