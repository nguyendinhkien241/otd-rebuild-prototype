/** Internal links of the cases module and the links it sends to other modules (plan/cases.md "Luồng"). */

export const casesHref = "/cases";

export const caseHref = (caseId: string) => `/cases/${caseId}`;

export const caseTicketHref = (caseId: string, ticketId: string) =>
	`/cases/${caseId}?dialog=cases-ticket&ticket=${ticketId}`;

export const clientHref = (clientId: string) => `/clients/${clientId}`;

export const caseTaskHref = (caseId: string, taskId: string) =>
	`/tasks?dialog=tasks-task&task=${taskId}&case=${caseId}`;

export const caseTasksHref = (caseId: string) => `/tasks?case=${caseId}`;

export const caseLettersHref = (caseId: string, type?: string) =>
	type
		? `/cases/${caseId}/letters?type=${encodeURIComponent(type)}`
		: `/cases/${caseId}/letters`;

export const caseWorkSheetHref = (caseId: string) =>
	`/cases/${caseId}/work-sheet`;

export const caseTrustPaymentHref = (caseId: string, ticketId: string) =>
	`/trust-accounting?dialog=trust-accounting-receipt&ticket=${ticketId}&returnTo=/cases/${caseId}`;

export const caseDisclosureRequestHref = (caseId: string) =>
	`/disclosure/new?case=${caseId}`;

export const caseDisclosureHref = (caseId: string) =>
	`/disclosure/cases/${caseId}`;

export const caseSubContractingHref = (caseId: string) =>
	`/subcontracting/${caseId}`;

export const newCaseHref = (clientId?: string) =>
	clientId
		? `/cases?dialog=cases-create&client=${clientId}`
		: "/cases?dialog=cases-create";

export const caseFinancialCapHref = (caseId: string) =>
	`/cases/${caseId}?edit=1&tab=financial&reminder=cap`;

export const watchListHref = "/cases/watch-list";
export const letterTemplatesHref = "/cases/letter-templates";
