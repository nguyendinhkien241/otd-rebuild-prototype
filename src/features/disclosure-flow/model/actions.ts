import { getCase } from "@/entities/case";
import {
	allDisclosures,
	createDisclosure,
	type Disclosure,
	updateDisclosure,
} from "@/entities/disclosure";
import {
	allDisclosurePdfs,
	createDisclosurePdf,
} from "@/entities/disclosure-pdf";
import { createDisclosurePdfTicket } from "@/entities/disclosure-pdf-ticket";
import {
	createDisclosureSend,
	type DisclosureSendChannel,
} from "@/entities/disclosure-send";
import {
	allDisclosureTickets,
	createDisclosureTickets,
	updateDisclosureTickets,
} from "@/entities/disclosure-tickets";
import { getOfficer } from "@/entities/officer";
import { allTickets, getTicket, updateTicket } from "@/entities/ticket";
import { localDate } from "@/shared/lib/format";
import {
	type DateField,
	type DisclosureDates,
	latestPdf,
	resendSplit,
	resolveTarget,
	splitFax,
	type TicketTarget,
} from "./derive";

/** Local date and time "YYYY-MM-DDTHH:mm:ss". */
export function nowLocal(d: Date = new Date()): string {
	const p = (n: number) => String(n).padStart(2, "0");
	return `${localDate(d)}T${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`;
}

/** Save a request (create or edit): the Disclosure row and its lines. Tickets removed from a saved request
 *  are cancelled with `cancelReason` (BR-DISC-21). Returns the request id. Disclosure keeps no audit (CBR-05). */
export function saveRequest(input: {
	id: string | undefined;
	clientId: string;
	caseId: string;
	additional: boolean;
	faxText: string;
	additionalText: string;
	ticketIds: string[];
	cancelReason?: string;
	userId: string;
}): string {
	const now = nowLocal();
	const fax = splitFax(input.faxText);
	const fields = {
		FaxArea: fax.area || undefined,
		FaxNum: fax.num || undefined,
		AdditionalText: input.additional
			? input.additionalText.trim() || undefined
			: undefined,
		LastEditedAt: now,
	};
	let id = input.id;
	if (id) updateDisclosure(id, fields);
	else {
		id = createDisclosure({
			fkClientID: input.clientId,
			fkTicketFileNumberID: input.caseId,
			ynAdditional: input.additional,
			...fields,
			DateCreated: localDate(),
			fkCreatedByUserID: input.userId,
			ynDeleted: false,
		}).id;
	}
	const own = allDisclosureTickets().filter(
		(l) => l.fkDisclosureID === id && l.LineStatus !== "Cancelled",
	);
	for (const l of own) {
		if (input.ticketIds.includes(l.fkTicketID)) {
			updateDisclosureTickets(l.id, {
				SortOrder: input.ticketIds.indexOf(l.fkTicketID) + 1,
			});
		} else {
			updateDisclosureTickets(l.id, {
				LineStatus: "Cancelled",
				CancelReason: input.cancelReason,
				fkCancelledByUserID: input.userId,
				DateCancelled: localDate(),
			});
		}
	}
	input.ticketIds.forEach((ticketId, i) => {
		if (own.some((l) => l.fkTicketID === ticketId)) return;
		createDisclosureTickets({
			fkDisclosureID: id as string,
			fkTicketID: ticketId,
			SortOrder: i + 1,
			LineStatus: "NotSent",
		});
	});
	return id;
}

/** Generate the PDF of a saved request: one DisclosurePdf and one DisclosurePdfTicket per ticket (BR-DISC-08/09). */
export function generatePdf(d: Disclosure, userId: string): void {
	const lines = allDisclosureTickets()
		.filter((l) => l.fkDisclosureID === d.id && l.LineStatus !== "Cancelled")
		.sort((a, b) => a.SortOrder - b.SortOrder);
	const kase = getCase(d.fkTicketFileNumberID);
	const officer = getOfficer(kase?.fkOfficerID ?? "");
	const previous = latestPdf(d.id, allDisclosurePdfs());
	const pdf = createDisclosurePdf({
		fkDisclosureID: d.id,
		fkSnapshotID: previous?.fkSnapshotID ?? "snp-0024",
		DateGenerated: nowLocal(),
		fkGeneratedByUserID: userId,
		fkCourtID: kase?.fkCourtID ?? "",
		PrintedFaxArea: d.FaxArea ?? "",
		PrintedFaxNum: d.FaxNum ?? "",
	});
	for (const l of lines) {
		const t = getTicket(l.fkTicketID);
		if (!t) continue;
		createDisclosurePdfTicket({
			fkDisclosurePdfID: pdf.id,
			fkTicketID: t.id,
			fkOfficeID: t.fkOfficeLocationID,
			PrintedTicketPart: t.TicketPart,
			fkOfficerID: kase?.fkOfficerID ?? "",
			OfficerLastName: officer?.LastName ?? "",
			OfficerBadgeNumber: officer?.BadgeNumber,
			OfficerDivisionNumber: officer?.DivisionNumber ?? "",
			AppearanceDate: kase?.["1stApp"] ?? "",
			AppearanceTime: kase?.Time ?? "",
			AppearanceRoom: kase?.Rm,
			OffencePOT: t.POT,
			OffenceDate: kase?.TicketDate ?? "",
			fkOffenseWordingID: t.fkOffenseWordingID ?? "",
		});
	}
}

export interface SendInput {
	date: string;
	channel: DisclosureSendChannel;
	sentTo: string;
	userId: string;
}

/** BR-DISC-14: mark a request as sent. FULL writes the dates on the Ticket, Additional on the line. */
export function markSent(d: Disclosure, s: SendInput): void {
	const pdf = latestPdf(d.id, allDisclosurePdfs());
	const lines = allDisclosureTickets().filter(
		(l) => l.fkDisclosureID === d.id && l.LineStatus !== "Cancelled",
	);
	updateDisclosure(d.id, { DateRequested: s.date });
	for (const l of lines) {
		updateDisclosureTickets(l.id, {
			LineStatus: "Sent",
			...(d.ynAdditional ? { DateRequested: s.date } : {}),
		});
		if (!d.ynAdditional) {
			updateTicket(l.fkTicketID, {
				fkDisclosureID: d.id,
				DateDisclosureRequested: s.date,
				ynDisclosureRequested: true,
				DateDisclosureReady: undefined,
			});
		}
		createDisclosureSend({
			fkDisclosureID: d.id,
			fkTicketID: l.fkTicketID,
			DateSent: s.date,
			ynResend: false,
			fkSentByUserID: s.userId,
			DateRecorded: nowLocal(),
			Channel: s.channel,
			SentTo: s.sentTo,
			fkDisclosurePdfID: pdf?.id ?? "",
		});
	}
}

/** BR-DISC-15: resend to the tickets still awaiting disclosure. */
export function resend(d: Disclosure, s: SendInput): void {
	const pdf = latestPdf(d.id, allDisclosurePdfs());
	const { eligible } = resendSplit({
		d,
		lines: allDisclosureTickets(),
		tickets: allTickets(),
	});
	updateDisclosure(d.id, { DateRequested: s.date });
	for (const { line, ticket } of eligible) {
		if (d.ynAdditional)
			updateDisclosureTickets(line.id, { DateRequested: s.date });
		else updateTicket(ticket.id, { DateDisclosureRequested: s.date });
		createDisclosureSend({
			fkDisclosureID: d.id,
			fkTicketID: ticket.id,
			DateSent: s.date,
			ynResend: true,
			fkSentByUserID: s.userId,
			DateRecorded: nowLocal(),
			Channel: s.channel,
			SentTo: s.sentTo,
			fkDisclosurePdfID: pdf?.id ?? "",
		});
	}
}

/** Cancel a whole unsent request (BR-DISC-21): the tickets are not touched. */
export function cancelRequest(
	id: string,
	reason: string,
	userId: string,
): void {
	const today = localDate();
	updateDisclosure(id, {
		ynDeleted: true,
		DeleteReason: reason,
		fkDeletedByUserID: userId,
		DateDeleted: today,
	});
	for (const l of allDisclosureTickets()) {
		if (l.fkDisclosureID === id && l.LineStatus === "NotSent")
			updateDisclosureTickets(l.id, {
				LineStatus: "Cancelled",
				CancelReason: reason,
				fkCancelledByUserID: userId,
				DateCancelled: today,
			});
	}
}

const TICKET_FIELD = {
	requested: "DateDisclosureRequested",
	ready: "DateDisclosureReady",
	received: "DateDisclosureReceived",
	reviewed: "DateDisclosureReviewed",
} as const;
const LINE_FIELD = {
	requested: "DateRequested",
	received: "DateReceived",
	reviewed: "DateReviewed",
} as const;

function resolve(target: TicketTarget) {
	return resolveTarget(target, {
		tickets: allTickets(),
		lines: allDisclosureTickets(),
		disclosures: allDisclosures(),
	});
}

/** Write (or clear, with `undefined`) dates of a ticket: FULL on the Ticket, Additional on the line. */
export function setDates(target: TicketTarget, patch: DisclosureDates): void {
	const r = resolve(target);
	if (!r) return;
	for (const key of Object.keys(patch) as DateField[]) {
		const value = patch[key];
		if (r.additional) {
			const f = LINE_FIELD[key as keyof typeof LINE_FIELD];
			if (f && r.line) updateDisclosureTickets(r.line.id, { [f]: value });
		} else {
			updateTicket(r.ticket.id, { [TICKET_FIELD[key]]: value });
		}
	}
}

/** BR-DISC-20: take a ticket off a sent request. The line is cancelled; for a FULL request the Ticket loses its request. */
export function cancelFromRequest(
	target: TicketTarget,
	reason: string,
	userId: string,
): void {
	const r = resolve(target);
	if (!r?.line) return;
	updateDisclosureTickets(r.line.id, {
		LineStatus: "Cancelled",
		CancelReason: reason,
		fkCancelledByUserID: userId,
		DateCancelled: localDate(),
	});
	if (!r.additional) {
		updateTicket(r.ticket.id, {
			fkDisclosureID: undefined,
			DateDisclosureRequested: undefined,
			DateDisclosureReady: undefined,
			ynDisclosureRequested: false,
		});
	}
}
