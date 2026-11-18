import type { AdditionalDisclosureItem } from "@/entities/additional-disclosure-item";
import type { Case } from "@/entities/case";
import { type Client, clientTitleName } from "@/entities/client";
import type { Court } from "@/entities/court";
import type { Disclosure } from "@/entities/disclosure";
import type { DisclosurePdf } from "@/entities/disclosure-pdf";
import type { DisclosurePdfTicket } from "@/entities/disclosure-pdf-ticket";
import type { DisclosureSend } from "@/entities/disclosure-send";
import type { DisclosureTickets } from "@/entities/disclosure-tickets";
import type { Icon } from "@/entities/icon";
import type { Office } from "@/entities/office";
import type { Officer } from "@/entities/officer";
import type { ProgramSettings } from "@/entities/program-settings";
import type { Ticket } from "@/entities/ticket";
import { TicketTicketPartLabels } from "@/entities/ticket";
import type { User } from "@/entities/user";

/** Everything the disclosure rules read (hooks gather it in `data.ts`; the rules below are pure). */
export interface DisclosureData {
	disclosures: Disclosure[];
	lines: DisclosureTickets[];
	pdfs: DisclosurePdf[];
	pdfTickets: DisclosurePdfTicket[];
	sends: DisclosureSend[];
	items: AdditionalDisclosureItem[];
	tickets: Ticket[];
	cases: Case[];
	clients: Client[];
	courts: Court[];
	icons: Icon[];
	officers: Officer[];
	offices: Office[];
	users: User[];
	settings: ProgramSettings | undefined;
}

export type DisclosureState =
	| "Awaiting"
	| "Ready for Pickup"
	| "Received"
	| "Reviewed";
export type RequestStatus = "Unsent" | "Sent" | "Cancelled";

/** Titles, breadcrumbs and info blocks: "FirstName Lastname". */
export const nameOf = (c: Client | undefined): string => clientTitleName(c);

/** L1 (BR-DISC-16): state of a FULL request, dates on the Ticket. `null` = no request date. */
export function ticketState(t: Ticket): DisclosureState | null {
	if (!t.DateDisclosureRequested) return null;
	if (t.DateDisclosureReviewed) return "Reviewed";
	if (t.DateDisclosureReceived) return "Received";
	if (t.DateDisclosureReady) return "Ready for Pickup";
	return "Awaiting";
}

/** L1: state of an Additional line, dates on the line itself. */
export function lineState(l: DisclosureTickets): DisclosureState | null {
	if (!l.DateRequested) return null;
	if (l.DateReviewed) return "Reviewed";
	if (l.DateReceived) return "Received";
	return "Awaiting";
}

/** L2 (SCR-DISC-09): Cancelled when deleted or every line is cancelled, Sent when a line was sent, else Unsent. */
export function requestStatus(
	d: Disclosure,
	lines: DisclosureTickets[],
): RequestStatus {
	const own = lines.filter((l) => l.fkDisclosureID === d.id);
	if (d.ynDeleted) return "Cancelled";
	if (own.length > 0 && own.every((l) => l.LineStatus === "Cancelled"))
		return "Cancelled";
	if (own.some((l) => l.LineStatus === "Sent")) return "Sent";
	return "Unsent";
}

export function typeLabel(d: Disclosure): "Full" | "Additional" {
	return d.ynAdditional ? "Additional" : "Full";
}

/** L3: newest PDF of the request. */
export function latestPdf(
	disclosureId: string,
	pdfs: DisclosurePdf[],
): DisclosurePdf | undefined {
	let best: DisclosurePdf | undefined;
	for (const p of pdfs) {
		if (p.fkDisclosureID !== disclosureId) continue;
		if (!best || p.DateGenerated > best.DateGenerated) best = p;
	}
	return best;
}

/** L3 (BR-DISC-11): the PDF is newer than the last edit of the request. */
export function pdfUpToDate(d: Disclosure, pdfs: DisclosurePdf[]): boolean {
	const p = latestPdf(d.id, pdfs);
	return !!p && d.LastEditedAt <= p.DateGenerated;
}

/** Lines of a request that still count (not Cancelled), in sort order. */
export function activeLines(
	disclosureId: string,
	lines: DisclosureTickets[],
): DisclosureTickets[] {
	return lines
		.filter(
			(l) => l.fkDisclosureID === disclosureId && l.LineStatus !== "Cancelled",
		)
		.sort((a, b) => a.SortOrder - b.SortOrder);
}

export function faxText(
	area: string | undefined,
	num: string | undefined,
): string {
	return area && num ? `${area}-${num}` : "";
}

/** BR-DISC-06: FaxArea = first 3 digits, FaxNum = the rest without the leading dash or spaces. */
export function splitFax(text: string): { area: string; num: string } {
	const m = /^\s*(\d{3})[-\s]*(.+?)\s*$/.exec(text);
	if (!m) return { area: "", num: "" };
	return { area: m[1] ?? "", num: m[2] ?? "" };
}

/** L6: the court's fax for the part of the first ticket. */
export function prefillFax(
	first: Ticket | undefined,
	court: Court | undefined,
): string {
	if (!first || !court) return "";
	const v =
		first.TicketPart === "part3"
			? court.Part3Fax
			: first.TicketPart === "mto"
				? court.MTOFax
				: court.Part1Fax;
	return v ?? "";
}

export function courtEmail(
	part: Ticket["TicketPart"] | undefined,
	court: Court | undefined,
): string {
	if (!court) return "";
	const v =
		part === "part3"
			? court.Part3Email
			: part === "mto"
				? court.MTOEmail
				: court.Part1Email;
	return v ?? "";
}

/** L5 (BR-DISC-01/04/05): tickets that can go on a request; `keepIds` stay even when no longer eligible. */
export function eligibleTickets(args: {
	caseId: string;
	additional: boolean;
	tickets: Ticket[];
	kase: Case | undefined;
	keepIds: string[];
}): Ticket[] {
	const { caseId, additional, tickets, kase, keepIds } = args;
	return tickets
		.filter((t) => t.fkTicketFileNumberID === caseId && !t.ynDeleted)
		.filter((t) => {
			if (keepIds.includes(t.id)) return true;
			if (t.Disposition || !kase?.["1stApp"]) return false;
			return additional
				? !!t.DateDisclosureReviewed
				: !t.DateDisclosureReceived;
		})
		.sort((a, b) => a.POT.localeCompare(b.POT));
}

/** L7 (BR-DISC-08/09): names of the fields missing before a PDF can be generated. */
export function missingForPdf(args: {
	kase: Case | undefined;
	tickets: Ticket[];
	officer: Officer | undefined;
	settings: ProgramSettings | undefined;
}): string[] {
	const { kase, tickets, officer, settings } = args;
	const out: string[] = [];
	if (!kase?.fkIconID) out.push("ICON");
	if (!kase?.fkCourtID) out.push("Court");
	if (!kase?.TicketDate) out.push("Offence Date");
	if (!kase?.fkOfficerID) out.push("Officer");
	if (!kase?.["1stApp"]) out.push("Next Appearance Date");
	if (!kase?.Time) out.push("Court Time");
	for (const t of tickets) {
		if (!t.POT) out.push("Offence #");
		if (!t.fkOffenseSectionID) out.push(`Offence Section (${t.POT})`);
		if (!t.fkOffenseWordingID) out.push(`Charge (${t.POT})`);
	}
	if (kase?.fkOfficerID) {
		if (!officer?.LastName) out.push("Officer Last Name");
		if (!officer?.DivisionNumber) out.push("Officer Division Number");
	}
	if (!settings?.SignatureFile) out.push("Signature");
	if (!settings?.["11BDefaultAgentName"]) out.push("Signer Name");
	return out;
}

/** L8 (BR-DISC-13): fields of a ticket or its case that changed since the latest PDF. `"POT: field"`. */
export function diffSincePdf(args: {
	disclosureId: string;
	tickets: Ticket[];
	kase: Case | undefined;
	pdfs: DisclosurePdf[];
	pdfTickets: DisclosurePdfTicket[];
}): string[] {
	const { disclosureId, tickets, kase, pdfs, pdfTickets } = args;
	const pdf = latestPdf(disclosureId, pdfs);
	if (!pdf) return [];
	const out: string[] = [];
	for (const t of tickets) {
		const snap = pdfTickets.find(
			(p) => p.fkDisclosurePdfID === pdf.id && p.fkTicketID === t.id,
		);
		if (!snap) continue;
		const pairs: [string, boolean][] = [
			["Part", t.TicketPart !== snap.PrintedTicketPart],
			["Office", t.fkOfficeLocationID !== snap.fkOfficeID],
			["Offence", (t.fkOffenseWordingID ?? "") !== snap.fkOffenseWordingID],
			["Officer", (kase?.fkOfficerID ?? "") !== snap.fkOfficerID],
			["Court Date", (kase?.["1stApp"] ?? "") !== snap.AppearanceDate],
			[
				"Court Time",
				(kase?.Time ?? "").slice(0, 5) !== snap.AppearanceTime.slice(0, 5),
			],
			["Room", (kase?.Rm ?? "") !== (snap.AppearanceRoom ?? "")],
		];
		for (const [name, differs] of pairs)
			if (differs) out.push(`${t.POT}: ${name}`);
	}
	return out;
}

/** L9 (BR-DISC-10): tickets whose Part or office differs from the first one. */
export function partOfficeDiffs(
	tickets: Ticket[],
	offices: Office[],
): string[] {
	const first = tickets[0];
	if (!first) return [];
	return tickets
		.slice(1)
		.filter(
			(t) =>
				t.TicketPart !== first.TicketPart ||
				t.fkOfficeLocationID !== first.fkOfficeLocationID,
		)
		.map(
			(t) =>
				`${t.POT}: Part ${TicketTicketPartLabels[t.TicketPart]} / office ${
					offices.find((o) => o.id === t.fkOfficeLocationID)?.OfficeName ?? ""
				}`,
		);
}

/** L10 (BR-DISC-03): other requests of the same kind that already hold the ticket. */
export function otherRequests(args: {
	ticket: Ticket;
	additional: boolean;
	excludeId: string | undefined;
	data: Pick<DisclosureData, "disclosures" | "lines">;
}): { pot: string; status: string }[] {
	const { ticket, additional, excludeId, data } = args;
	const out: { pot: string; status: string }[] = [];
	for (const l of data.lines) {
		if (l.fkTicketID !== ticket.id || l.fkDisclosureID === excludeId) continue;
		if (l.LineStatus === "Cancelled") continue;
		const d = data.disclosures.find((x) => x.id === l.fkDisclosureID);
		if (!d || d.ynDeleted || d.ynAdditional !== additional) continue;
		if (l.LineStatus === "NotSent") {
			out.push({ pot: ticket.POT, status: "On an unsent request" });
			continue;
		}
		if (additional) {
			if (lineState(l) === "Awaiting")
				out.push({ pot: ticket.POT, status: "Awaiting disclosure" });
		} else if (ticket.fkDisclosureID === d.id) {
			const s = ticketState(ticket);
			if (s === "Awaiting")
				out.push({ pot: ticket.POT, status: "Awaiting disclosure" });
			else if (s === "Ready for Pickup")
				out.push({ pot: ticket.POT, status: "Ready for Pickup" });
		}
	}
	return out;
}

/** BR-DISC-12 (MSG_DISC_E05): tickets that can no longer be sent on the request, with the reason. */
export function sendBlockers(args: {
	d: Disclosure;
	tickets: Ticket[];
	kase: Case | undefined;
	pdfs: DisclosurePdf[];
}): { pot: string; reason: string }[] {
	const { d, tickets, kase, pdfs } = args;
	const pdf = latestPdf(d.id, pdfs);
	const out: { pot: string; reason: string }[] = [];
	for (const t of tickets) {
		if (t.ynDeleted) out.push({ pot: t.POT, reason: "Removed" });
		else if (t.Disposition)
			out.push({ pot: t.POT, reason: "Has a disposition" });
		else if (!d.ynAdditional && t.DateDisclosureReceived)
			out.push({ pot: t.POT, reason: "Already received" });
		else if (d.ynAdditional && !t.DateDisclosureReviewed)
			out.push({ pot: t.POT, reason: "Not reviewed" });
		else if (pdf && kase && kase.fkCourtID !== pdf.fkCourtID)
			out.push({ pot: t.POT, reason: "Court changed" });
	}
	return out;
}

/** BR-DISC-15: lines of a sent request that can still be resent (still awaiting), and the others (skipped). */
export function resendSplit(args: {
	d: Disclosure;
	lines: DisclosureTickets[];
	tickets: Ticket[];
}): {
	eligible: { line: DisclosureTickets; ticket: Ticket }[];
	skipped: { line: DisclosureTickets; ticket: Ticket }[];
} {
	const { d, lines, tickets } = args;
	const eligible: { line: DisclosureTickets; ticket: Ticket }[] = [];
	const skipped: { line: DisclosureTickets; ticket: Ticket }[] = [];
	for (const line of activeLines(d.id, lines)) {
		const ticket = tickets.find((t) => t.id === line.fkTicketID);
		if (!ticket) continue;
		const awaiting = d.ynAdditional
			? lineState(line) === "Awaiting"
			: ticket.fkDisclosureID === d.id && ticketState(ticket) === "Awaiting";
		(line.LineStatus === "Sent" && awaiting ? eligible : skipped).push({
			line,
			ticket,
		});
	}
	return { eligible, skipped };
}

export function daysBetween(from: string, to: string): number {
	const t = (s: string) => {
		const [y = 0, m = 1, d = 1] = s.slice(0, 10).split("-").map(Number);
		return Date.UTC(y, m - 1, d);
	};
	return Math.round((t(to) - t(from)) / 86_400_000);
}

/** Label of an Additional item in the "Missing Items" list (ShortForm, else the first 40 characters). */
export function itemLabel(i: AdditionalDisclosureItem): string {
	return i.ShortForm?.trim() || i.Description.slice(0, 40);
}

/** The four dates of a ticket on its current request (FULL: on the Ticket, Additional: on the line). */
export interface DisclosureDates {
	requested?: string;
	ready?: string;
	received?: string;
	reviewed?: string;
}
export type DateField = keyof DisclosureDates;

/** Which ticket (and, for an Additional request, which line) an action works on. */
export interface TicketTarget {
	ticketId: string;
	lineId?: string;
}

export interface ResolvedTarget {
	ticket: Ticket;
	line: DisclosureTickets | undefined;
	d: Disclosure | undefined;
	additional: boolean;
}

/** Find the line and request behind a target. FULL without `lineId`: the line of the ticket's current request. */
export function resolveTarget(
	target: TicketTarget,
	data: Pick<DisclosureData, "tickets" | "lines" | "disclosures">,
): ResolvedTarget | undefined {
	const ticket = data.tickets.find((t) => t.id === target.ticketId);
	if (!ticket) return undefined;
	const line = target.lineId
		? data.lines.find((l) => l.id === target.lineId)
		: data.lines.find(
				(l) =>
					l.fkTicketID === ticket.id &&
					l.fkDisclosureID === ticket.fkDisclosureID &&
					l.LineStatus !== "Cancelled",
			);
	const d = data.disclosures.find(
		(x) => x.id === (line?.fkDisclosureID ?? ticket.fkDisclosureID),
	);
	return { ticket, line, d, additional: !!d?.ynAdditional };
}

export function datesOf(r: ResolvedTarget): DisclosureDates {
	if (r.additional)
		return {
			requested: r.line?.DateRequested,
			received: r.line?.DateReceived,
			reviewed: r.line?.DateReviewed,
		};
	const t = r.ticket;
	return {
		requested: t.DateDisclosureRequested,
		ready: t.DateDisclosureReady,
		received: t.DateDisclosureReceived,
		reviewed: t.DateDisclosureReviewed,
	};
}

/** VAL-DISC-03/04/05/11 (MSG_DISC_E08): fields whose date is not valid. */
export function dateProblems(
	v: DisclosureDates,
	today: string,
): Set<DateField> {
	const bad = new Set<DateField>();
	const keys: DateField[] = ["requested", "ready", "received", "reviewed"];
	for (const k of keys) {
		const x = v[k];
		if (x && x > today) bad.add(k);
	}
	if (v.requested) {
		for (const k of ["ready", "received", "reviewed"] as const)
			if (v[k] && (v[k] as string) < v.requested) bad.add(k);
	}
	if (v.ready && v.received && v.ready > v.received) bad.add("ready");
	if (v.reviewed && v.received && v.reviewed < v.received) bad.add("reviewed");
	if (v.reviewed && !v.received) bad.add("reviewed");
	return bad;
}

/** L11 (BR-DISC-19, MSG_DISC_C02/C03): other tickets of the same request that are still awaiting disclosure. */
export function relatedTargets(
	target: TicketTarget,
	data: Pick<DisclosureData, "tickets" | "lines" | "disclosures">,
): { ticketId: string; lineId?: string; pot: string }[] {
	const r = resolveTarget(target, data);
	if (!r?.d) return [];
	const d = r.d;
	const out: { ticketId: string; lineId?: string; pot: string }[] = [];
	for (const l of activeLines(d.id, data.lines)) {
		if (l.fkTicketID === r.ticket.id || l.LineStatus !== "Sent") continue;
		const t = data.tickets.find((x) => x.id === l.fkTicketID);
		if (!t || t.ynDeleted) continue;
		const awaiting = d.ynAdditional
			? lineState(l) === "Awaiting"
			: t.fkDisclosureID === d.id && ticketState(t) === "Awaiting";
		if (awaiting)
			out.push({
				ticketId: t.id,
				lineId: d.ynAdditional ? l.id : undefined,
				pot: t.POT,
			});
	}
	return out;
}
