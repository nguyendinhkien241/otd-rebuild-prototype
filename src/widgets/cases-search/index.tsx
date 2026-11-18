"use client";

import { useMemo } from "react";
import { useCases } from "@/entities/case";
import { useClients } from "@/entities/client";
import { useTickets } from "@/entities/ticket";
import { caseHref, clientName } from "@/features/cases-core";
import { SearchResultList } from "@/shared/ui";

interface GroupProps {
	query: string;
	onNavigate: () => void;
}

/** Global search group "Cases" (REQ-CASE-17): exact File # or Closed File #; deleted Cases and Cases of deleted
 *  clients stay out (CBR-21). */
export function CasesSearchGroup({ query, onNavigate }: GroupProps) {
	const cases = useCases();
	const clients = useClients();
	const q = query.trim();
	const items = useMemo(() => {
		if (!q) return [];
		const byId = new Map(clients.map((c) => [c.id, c]));
		return cases
			.filter((c) => {
				if (c.ynDeleted || byId.get(c.fkClientID)?.ynDeleted) return false;
				return (
					String(c.FileNumber) === q ||
					(c.FileNumberClosed !== undefined && String(c.FileNumberClosed) === q)
				);
			})
			.map((c) => ({
				id: c.id,
				href: caseHref(c.id),
				title: `${c.FileNumber} ${clientName(byId.get(c.fkClientID))}`,
				meta:
					c.FileNumberClosed !== undefined && String(c.FileNumberClosed) === q
						? `Closed File # ${c.FileNumberClosed}`
						: c.Status,
			}));
	}, [cases, clients, q]);
	return (
		<SearchResultList
			data-testid="search-cases"
			items={items}
			onNavigate={onNavigate}
		/>
	);
}

/** Global search group "Tickets" (REQ-CASE-29): POT contains the text (case and spaces ignored), up to 8. The link
 *  goes to the client's tab Tickets at that ticket. */
export function TicketsSearchGroup({ query, onNavigate }: GroupProps) {
	const tickets = useTickets();
	const cases = useCases();
	const clients = useClients();
	const q = query.replace(/\s+/g, "").toLowerCase();
	const items = useMemo(() => {
		if (!q) return [];
		const clientGone = new Set(
			clients.filter((c) => c.ynDeleted).map((c) => c.id),
		);
		const fileNumber = new Map(cases.map((c) => [c.id, c.FileNumber]));
		return tickets
			.filter(
				(t) =>
					!t.ynDeleted &&
					!clientGone.has(t.fkClientID) &&
					t.POT.replace(/\s+/g, "").toLowerCase().includes(q),
			)
			.slice(0, 8)
			.map((t) => ({
				id: t.id,
				href: `/clients/${t.fkClientID}?tab=tickets&ticket=${t.id}`,
				title: t.POT,
				meta: `File # ${fileNumber.get(t.fkTicketFileNumberID) ?? ""}`,
			}));
	}, [tickets, cases, clients, q]);
	return (
		<SearchResultList
			data-testid="search-tickets"
			items={items}
			onNavigate={onNavigate}
		/>
	);
}
