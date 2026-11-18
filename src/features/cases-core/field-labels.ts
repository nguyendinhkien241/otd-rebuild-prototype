import { formatDate } from "@/shared/lib/format";

/** UI labels (the SCR labels) of the data.md field names the audit log records, for the History dialogs. */
export const CASE_FIELD_LABELS: Record<string, string> = {
	Status: "Status",
	DateOpened: "Date Opened",
	fkInterviewerID: "Interviewer",
	TicketDate: "Offence Date",
	fkIconID: "ICON",
	fkCourtID: "Court",
	fkOfficerID: "Charging Officer",
	ynAccident: "Accident",
	ynCVOR: "CVOR",
	FilingForm: "Filing Form",
	DateFiled: "Date Filed",
	"1stApp": "1st Appearance Date",
	Time: "Time",
	Rm: "Court Room",
	fkTicketTypeID: "Appearance Type",
	ynToAttend: "Client to Attend?",
	fkAgentAppearingID: "Handling Agent",
	"11BDate": "Date 11(b) Filed",
	Interpreteur: "Interpreter",
	SpecialInstructions: "Client's Instructions",
	Notes: "Case Notes",
	FactsOfCase: "Facts of the Case",
	dtDateRetained: "Date Retained",
	ynProBono: "Pro Bono",
	Fee: "Fee",
	FeeTotal: "Total",
	ynDisableCappedBilling: "Disable Capped Billing",
	SubContractDirection: "Sub Contract",
	fkIncomingCompanyID: "Incoming Firm",
	FileNumberClosed: "Closed File #",
	DateClosed: "Date Closed",
};

export const TICKET_FIELD_LABELS: Record<string, string> = {
	POT: "POT #",
	TicketPart: "Part",
	fkOffenseSectionID: "Offence Section",
	fkOffenseWordingID: "Offence Wording",
	SpeedingGoing: "Speed Going",
	SpeedingInA: "Speed In A",
	WeightOver: "Weight Over",
	SetFine: "Set Fine",
	Notes: "Notes",
	Disposition: "Disposition",
	DispositionNotes: "Disposition Notes",
	DateDispositionEntered: "Disposition Entered",
	fkProbationID: "Probation",
	HePays: "Fine to Pay",
	VictimFineSurcharge: "Victim Fine Surcharge",
	WePay: "We Pay",
	DateFinePaid: "Date Fine Paid",
	Terms: "Terms",
	fkGuiltyOffenseSectionID: "Guilty Offence Section",
	fkGuiltyOffenseWordingID: "Guilty Offence Wording",
	GuiltySpeedingGoing: "Guilty Speed Going",
	GuiltySpeedingInA: "Guilty Speed In A",
	GuiltyWeightOver: "Guilty Weight Over",
	fkTicketFileNumberID: "File #",
	fkOfficeLocationID: "Office",
	fkAgentID: "Handling Office",
	AutoDisc: "Queued",
	Updates: "Changes Made to Ticket Information",
	ynDisclosureRequested: "Disclosure Requested",
	DateDisclosureRequested: "Disclosure Requested",
};

const VALUE_LABELS: Record<string, string> = {
	nia: "NIA",
	"form-3": "Form 3",
	"form-4": "Form 4",
	none: "None",
	incoming: "Incoming",
	outgoing: "Outgoing",
};

/** An audit value as shown: ISO dates as "Nov 24, 2026", enumerations by their label. */
export function auditValueLabel(v: string | undefined): string | undefined {
	if (v === undefined) return v;
	if (/^\d{4}-\d{2}-\d{2}$/.test(v)) return formatDate(v);
	return VALUE_LABELS[v] ?? v;
}
