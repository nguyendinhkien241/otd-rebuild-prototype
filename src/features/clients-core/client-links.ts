/** Links from clients to other modules. Every link carries `client=<id>` (the target ignores it when unused). */

/** Create Case dialog of cases; Cancel or close returns to `returnTo` (the page the user came from). */
export function casesCreateHref(clientId: string, returnTo: string): string {
	return `/cases?dialog=cases-create&client=${clientId}&returnTo=${encodeURIComponent(returnTo)}`;
}

export function caseHref(caseId: string): string {
	return `/cases/${caseId}`;
}

/** Ticket dialog on the case page. */
export function ticketHref(
	caseId: string,
	ticketId: string,
	clientId: string,
): string {
	return `/cases/${caseId}?dialog=cases-ticket&ticket=${ticketId}&client=${clientId}`;
}

/** Trust receipt dialog; trust-accounting returns to `/clients/<id>` after Save or Cancel. */
export function trustPaymentHref(clientId: string): string {
	return `/trust-accounting?dialog=trust-accounting-receipt&client=${clientId}&returnTo=/clients/${clientId}`;
}

export function disclosureAffidavitHref(clientId: string): string {
	return `/disclosure?dialog=disclosure-affidavit&client=${clientId}`;
}

export function clientHref(clientId: string): string {
	return `/clients/${clientId}`;
}

export function clientHistoryHref(clientId: string, tab?: string): string {
	return `/clients/${clientId}/history${tab ? `?tab=${tab}` : ""}`;
}
