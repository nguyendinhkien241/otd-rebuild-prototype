import { useMemo } from "react";
import type { Case } from "@/entities/case";
import { clientTableName } from "@/entities/client";
import type { Disclosure } from "@/entities/disclosure";
import type { Ticket } from "@/entities/ticket";
import { localDate } from "@/shared/lib/format";
import { useDisclosureData } from "./data";
import {
	activeLines,
	type DisclosureData,
	daysBetween,
	latestPdf,
	lineState,
	type RequestStatus,
	requestStatus,
	ticketState,
	typeLabel,
} from "./derive";

const courtName = (data: DisclosureData, kase: Case | undefined) =>
	data.courts.find((c) => c.id === kase?.fkCourtID)?.CourtName ?? "";

/** Row of the `/disclosure` list (SCR-DISC-09). */
export interface RequestRow {
	id: string;
	disclosure: Disclosure;
	clientId: string;
	client: string;
	caseId: string;
	fileNumber: string;
	type: "Full" | "Additional";
	pots: string;
	status: RequestStatus;
	dateSent: string | undefined;
	created: string;
	hasPdf: boolean;
}

export function buildRequestRows(data: DisclosureData): RequestRow[] {
	return data.disclosures
		.map((d) => {
			const kase = data.cases.find((c) => c.id === d.fkTicketFileNumberID);
			const pots = activeLines(d.id, data.lines)
				.map((l) => data.tickets.find((t) => t.id === l.fkTicketID)?.POT ?? "")
				.filter(Boolean)
				.join(", ");
			return {
				id: d.id,
				disclosure: d,
				clientId: d.fkClientID,
				client: clientTableName(
					data.clients.find((c) => c.id === d.fkClientID),
				),
				caseId: d.fkTicketFileNumberID,
				fileNumber: kase ? String(kase.FileNumber) : "",
				type: typeLabel(d),
				pots,
				status: requestStatus(d, data.lines),
				dateSent: d.DateRequested,
				created: d.DateCreated,
				hasPdf: !!latestPdf(d.id, data.pdfs),
			};
		})
		.sort((a, b) => b.created.localeCompare(a.created));
}

export function useRequestRows(): RequestRow[] {
	const data = useDisclosureData();
	return useMemo(() => buildRequestRows(data), [data]);
}

interface TicketRowBase {
	key: string;
	ticket: Ticket;
	kase: Case | undefined;
	caseId: string;
	client: string;
	court: string;
	courtDate: string | undefined;
	icon: string;
	disclosureId: string;
}

/** Row of `/disclosure/overdue` (L4, BR-DISC-17). */
export interface OverdueRow extends TicketRowBase {
	type: "Full" | "Additional";
	requested: string;
	days: number;
	lineId: string;
}

export function buildOverdueRows(data: DisclosureData): OverdueRow[] {
	const today = localDate();
	const out: OverdueRow[] = [];
	for (const l of data.lines) {
		if (l.LineStatus !== "Sent") continue;
		const d = data.disclosures.find((x) => x.id === l.fkDisclosureID);
		const t = data.tickets.find((x) => x.id === l.fkTicketID);
		if (!d || d.ynDeleted || !t || t.ynDeleted || t.Disposition) continue;
		let requested: string | undefined;
		if (d.ynAdditional) {
			if (lineState(l) === "Awaiting") requested = l.DateRequested;
		} else if (t.fkDisclosureID === d.id && ticketState(t) === "Awaiting") {
			requested = t.DateDisclosureRequested;
		}
		if (!requested) continue;
		const kase = data.cases.find((c) => c.id === t.fkTicketFileNumberID);
		out.push({
			key: l.id,
			ticket: t,
			kase,
			caseId: t.fkTicketFileNumberID,
			client: clientTableName(data.clients.find((c) => c.id === t.fkClientID)),
			court: courtName(data, kase),
			courtDate: kase?.["1stApp"],
			icon: data.icons.find((i) => i.id === kase?.fkIconID)?.ICON ?? "",
			disclosureId: d.id,
			type: typeLabel(d),
			requested,
			days: daysBetween(requested, today),
			lineId: l.id,
		});
	}
	return out.sort((a, b) => a.requested.localeCompare(b.requested));
}

export function useOverdueRows(): OverdueRow[] {
	const data = useDisclosureData();
	return useMemo(() => buildOverdueRows(data), [data]);
}

/** Row of `/disclosure/ready` (L4, BR-DISC-27). */
export interface ReadyRow extends TicketRowBase {
	ready: string;
}

export function buildReadyRows(data: DisclosureData): ReadyRow[] {
	const out: ReadyRow[] = [];
	for (const t of data.tickets) {
		if (t.ynDeleted || t.Disposition) continue;
		if (!t.DateDisclosureReady || t.DateDisclosureReceived) continue;
		const line = data.lines.find(
			(l) =>
				l.fkTicketID === t.id &&
				l.fkDisclosureID === t.fkDisclosureID &&
				l.LineStatus === "Sent",
		);
		if (!line) continue;
		const kase = data.cases.find((c) => c.id === t.fkTicketFileNumberID);
		out.push({
			key: t.id,
			ticket: t,
			kase,
			caseId: t.fkTicketFileNumberID,
			client: clientTableName(data.clients.find((c) => c.id === t.fkClientID)),
			court: courtName(data, kase),
			courtDate: kase?.["1stApp"],
			icon: data.icons.find((i) => i.id === kase?.fkIconID)?.ICON ?? "",
			disclosureId: line.fkDisclosureID,
			ready: t.DateDisclosureReady,
		});
	}
	return out.sort((a, b) =>
		(a.courtDate ?? "9999").localeCompare(b.courtDate ?? "9999"),
	);
}

export function useReadyRows(): ReadyRow[] {
	const data = useDisclosureData();
	return useMemo(() => buildReadyRows(data), [data]);
}

/** Row of `/disclosure/unsent` (L4, BR-DISC-28). */
export interface UnsentRow {
	id: string;
	client: string;
	caseId: string;
	fileNumber: string;
	type: "Full" | "Additional";
	pots: string;
	created: string;
	hasPdf: boolean;
}

export function useUnsentRows(): UnsentRow[] {
	const data = useDisclosureData();
	return useMemo(
		() =>
			buildRequestRows(data)
				.filter((r) => {
					if (r.disclosure.ynDeleted) return false;
					return data.lines.some(
						(l) =>
							l.fkDisclosureID === r.id &&
							l.LineStatus === "NotSent" &&
							!data.tickets.find((t) => t.id === l.fkTicketID)?.ynDeleted,
					);
				})
				.map((r) => ({
					id: r.id,
					client: r.client,
					caseId: r.caseId,
					fileNumber: r.fileNumber,
					type: r.type,
					pots: r.pots,
					created: r.created,
					hasPdf: r.hasPdf,
				})),
		[data],
	);
}

/** Row of "Queued Reports" (REQ-DISC-13): AutoDisc tickets with no request yet. */
export interface QueuedRow {
	key: string;
	client: string;
	pot: string;
	trialDate: string | undefined;
	sendBy: string | undefined;
}

export function useQueuedRows(): QueuedRow[] {
	const data = useDisclosureData();
	return useMemo(() => {
		const rows: (QueuedRow & { last: string })[] = [];
		for (const t of data.tickets) {
			if (t.ynDeleted || !t.AutoDisc || t.Disposition) continue;
			if (t.DateDisclosureRequested) continue;
			const kase = data.cases.find((c) => c.id === t.fkTicketFileNumberID);
			const client = data.clients.find((c) => c.id === t.fkClientID);
			const app = kase?.["1stApp"];
			rows.push({
				key: t.id,
				client: clientTableName(client),
				pot: t.POT,
				trialDate: app,
				sendBy: app ? shiftDays(app, -63) : undefined,
				last: client?.Lastname ?? "",
			});
		}
		return rows
			.sort(
				(a, b) =>
					(a.trialDate ?? "9999").localeCompare(b.trialDate ?? "9999") ||
					a.last.localeCompare(b.last),
			)
			.map(({ last: _last, ...r }) => r);
	}, [data]);
}

function shiftDays(day: string, n: number): string {
	const [y = 0, m = 1, d = 1] = day.slice(0, 10).split("-").map(Number);
	return localDate(new Date(y, m - 1, d + n));
}
