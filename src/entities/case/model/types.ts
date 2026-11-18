export const CaseStatusValues = ["Open", "Closed"] as const;
export type CaseStatus = (typeof CaseStatusValues)[number];
export const CaseStatusLabels: Record<CaseStatus, string> = {
	Open: "Open",
	Closed: "Closed",
};

export const CaseFilingFormValues = ["nia", "form-3", "form-4"] as const;
export type CaseFilingForm = (typeof CaseFilingFormValues)[number];
export const CaseFilingFormLabels: Record<CaseFilingForm, string> = {
	nia: "NIA",
	"form-3": "Form 3",
	"form-4": "Form 4",
};

export const CaseSubContractDirectionValues = [
	"none",
	"incoming",
	"outgoing",
] as const;
export type CaseSubContractDirection =
	(typeof CaseSubContractDirectionValues)[number];
export const CaseSubContractDirectionLabels: Record<
	CaseSubContractDirection,
	string
> = {
	none: "None",
	incoming: "Incoming",
	outgoing: "Outgoing",
};

export interface Case {
	id: string;
	FileNumber: number;
	fkClientID: string;
	DateOpened: string;
	fkInterviewerID?: string;
	Status: CaseStatus;
	FileNumberClosed?: number;
	DateClosed?: string;
	ynDeleted: boolean;
	TicketDate?: string;
	fkIconID?: string;
	fkCourtID?: string;
	fkOfficerID?: string;
	ynAccident?: boolean;
	ynCVOR?: boolean;
	FilingForm?: CaseFilingForm;
	DateFiled?: string;
	"1stApp"?: string;
	Time?: string;
	Rm?: string;
	fkTicketTypeID?: string;
	ynToAttend?: boolean;
	fkAgentAppearingID?: string;
	"11BDate"?: string;
	Interpreteur?: string;
	SpecialInstructions?: string;
	Notes?: string;
	FactsOfCase?: string;
	dtDateRetained?: string;
	ynProBono?: boolean;
	Fee?: number;
	FeeTotal?: number;
	ynDisableCappedBilling: boolean;
	SubContractDirection: CaseSubContractDirection;
	fkIncomingCompanyID?: string;
}

export type CaseInput = Omit<Case, "id">;
