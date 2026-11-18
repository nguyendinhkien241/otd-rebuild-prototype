"use client";

import { useMemo } from "react";
import { type Case, useCases } from "@/entities/case";
import { useClients } from "@/entities/client";
import { useDispositions } from "@/entities/disposition";
import { type Ticket, useTickets } from "@/entities/ticket";
import type { TicketType } from "@/entities/ticket-type";

/** Tickets of a Case, not deleted, by `CustomerTicketNumber`. */
export function useCaseTickets(caseId: string | undefined): Ticket[] {
	const tickets = useTickets();
	return useMemo(
		() =>
			tickets
				.filter((t) => !t.ynDeleted && t.fkTicketFileNumberID === caseId)
				.sort((a, b) => a.CustomerTicketNumber - b.CustomerTicketNumber),
		[tickets, caseId],
	);
}

/** Cases the lists show: not deleted, client not deleted (CBR-21). */
export function useVisibleCases(): Case[] {
	const cases = useCases();
	const clients = useClients();
	return useMemo(() => {
		const gone = new Set(clients.filter((c) => c.ynDeleted).map((c) => c.id));
		return cases.filter((c) => !c.ynDeleted && !gone.has(c.fkClientID));
	}, [cases, clients]);
}

const DONE_CODES = new Set(["not-retained", "no-go", "cnf"]);

export interface UpcomingCourtTicket {
	ticket: Ticket;
	kase: Case;
}

/** Tickets with a court date from `from` to `to` (both "YYYY-MM-DD", inclusive), not deleted, of Cases and
 *  clients not deleted; dispositions not-retained, no-go and cnf are left out (REQ-CASE-16, BR-CASE-36).
 *  Sorted by date, then time. The same list backs the Today block and the "Upcoming Cases" report. */
export function useUpcomingCourtTickets(range: {
	from: string;
	to: string;
}): UpcomingCourtTicket[] {
	const cases = useVisibleCases();
	const tickets = useTickets();
	const dispositions = useDispositions();
	const { from, to } = range;
	return useMemo(() => {
		const doneIds = new Set(
			dispositions
				.filter((d) => d.SystemCode && DONE_CODES.has(d.SystemCode))
				.map((d) => d.id),
		);
		const byCase = new Map(cases.map((c) => [c.id, c]));
		const out: UpcomingCourtTicket[] = [];
		for (const t of tickets) {
			if (t.ynDeleted) continue;
			const kase = byCase.get(t.fkTicketFileNumberID);
			const date = kase?.["1stApp"];
			if (!kase || !date || date < from || date > to) continue;
			if (t.Disposition && doneIds.has(t.Disposition)) continue;
			out.push({ ticket: t, kase });
		}
		return out.sort((a, b) => {
			const ka = `${a.kase["1stApp"]} ${a.kase.Time ?? ""}`;
			const kb = `${b.kase["1stApp"]} ${b.kase.Time ?? ""}`;
			return ka.localeCompare(kb);
		});
	}, [cases, tickets, dispositions, from, to]);
}

/** "F/A" style label of the next court date's appearance type (Case.fkTicketTypeID). */
export function nextCourtLabel(
	kase: Pick<Case, "fkTicketTypeID">,
	types: TicketType[],
): string {
	return types.find((t) => t.id === kase.fkTicketTypeID)?.Description ?? "";
}
