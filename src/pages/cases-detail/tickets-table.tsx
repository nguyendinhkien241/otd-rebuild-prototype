"use client";

import type { ReactNode } from "react";
import type { Ticket } from "@/entities/ticket";
import { caseTicketHref, useTicketLookups } from "@/features/cases-core";
import { type Column, DataTable, Link, Mono } from "@/shared/ui";

/** Tickets of a Case (POT #, Part, Offence Section, Offence Wording, Disposition): the tab Tickets of the overview
 *  and the read-only "Tickets" group of the edit form. A row opens the ticket dialog. */
export function CaseTicketsTable({
	caseId,
	tickets,
	onOpen,
	empty,
	...rest
}: {
	caseId: string;
	tickets: Ticket[];
	onOpen: (ticket: Ticket) => void;
	empty?: ReactNode;
	"data-testid": string;
}) {
	const tk = useTicketLookups();
	const columns: Column<Ticket>[] = [
		{
			id: "pot",
			name: "POT #",
			width: 136,
			isRowHeader: true,
			render: (t) => (
				<Link
					data-testid="cases-detail-link-ticket"
					href={caseTicketHref(caseId, t.id)}
				>
					<Mono>{t.POT}</Mono>
				</Link>
			),
		},
		{ id: "part", name: "Part", width: 88, render: tk.partLabel },
		{
			id: "section",
			name: "Offence Section",
			width: 200,
			render: (t) => (
				<span className="block truncate">
					{tk.sectionNumber(t)}{" "}
					<span className="text-fg-muted">{tk.sectionShortForm(t)}</span>
				</span>
			),
		},
		{
			id: "wording",
			name: "Offence Wording",
			wrap: true,
			render: (t) => (
				<>
					{tk.wording(t)}
					{tk.speed(t) ? (
						<span className="text-fg-muted ml-2">{tk.speed(t)}</span>
					) : null}
				</>
			),
		},
		{
			id: "disposition",
			name: "Disposition",
			width: 152,
			render: tk.disposition,
		},
	];
	return (
		<DataTable
			aria-label="Tickets"
			columns={columns}
			data-testid={rest["data-testid"]}
			empty={empty}
			getRowId={(t) => t.id}
			onRowAction={onOpen}
			rowDataAttrs={(t) => ({ "data-row": "ticket", "data-pot": t.POT })}
			rows={tickets}
		/>
	);
}
