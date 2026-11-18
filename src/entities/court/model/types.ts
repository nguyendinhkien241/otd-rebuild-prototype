export interface Court {
	id: string;
	CourtName: string;
	Address1: string;
	Address2?: string;
	City: string;
	fkProvinceID?: string;
	PostalCode?: string;
	Region?: string;
	Fax?: string;
	fkIconID: string;
	CourtTravelAmount?: number;
	FineWebsite?: string;
	AppealAddress1?: string;
	AppealAddress2?: string;
	AppealCity?: string;
	AppealfkProvinceID?: string;
	AppealPostalCode?: string;
	MTOContact?: string;
	MTOPhone?: string;
	MTOFax?: string;
	MTOEmail?: string;
	Part1Contact?: string;
	Part1Address?: string;
	Part1City?: string;
	Part1Province?: string;
	Part1Postal?: string;
	Part1Phone?: string;
	Part1Fax?: string;
	Part1Email?: string;
	Part3Contact?: string;
	Part3Address?: string;
	Part3City?: string;
	Part3Province?: string;
	Part3Postal?: string;
	Part3Phone?: string;
	Part3Fax?: string;
	Part3Email?: string;
	TemplateCode?: CourtTemplateCode;
	DefaultFilingForm?: CourtDefaultFilingForm;
	ynIsActive: boolean;
	ynDeleted: boolean;
}

export type CourtInput = Omit<Court, "id">;

export const CourtTemplateCodeValues = ["toronto", "york"] as const;
export type CourtTemplateCode = (typeof CourtTemplateCodeValues)[number];
export const CourtTemplateCodeLabels: Record<CourtTemplateCode, string> = {
	toronto: "Toronto",
	york: "York",
};

export const CourtDefaultFilingFormValues = [
	"nia",
	"form-3",
	"form-4",
] as const;
export type CourtDefaultFilingForm =
	(typeof CourtDefaultFilingFormValues)[number];
export const CourtDefaultFilingFormLabels: Record<
	CourtDefaultFilingForm,
	string
> = {
	nia: "NIA",
	"form-3": "Form 3",
	"form-4": "Form 4",
};
