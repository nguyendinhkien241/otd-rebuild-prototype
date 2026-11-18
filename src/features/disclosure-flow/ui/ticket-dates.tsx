"use client";

import type { DisclosureTickets } from "@/entities/disclosure-tickets";
import { DisclosureTicketsLineStatusLabels } from "@/entities/disclosure-tickets";
import type { Ticket } from "@/entities/ticket";
import {
	type Column,
	DataTable,
	DateCell,
	EmptyState,
	Link,
} from "@/shared/ui";
import { useDisclosureData } from "../model/data";
import { typeLabel } from "../model/derive";

function DateItem({
	id,
	label,
	value,
}: {
	id: string;
	label: string;
	value: string | undefined;
}) {
	const labelId = `${id}-label`;
	return (
		<div className="flex min-w-0 flex-col gap-1">
			<dt className="text-caption text-fg-muted" id={labelId}>
				{label}
			</dt>
			<dd className="text-body text-fg min-h-5">
				<output aria-labelledby={labelId} data-testid={id}>
					{value ? (
						<DateCell value={value} />
					) : (
						<span className="text-fg-muted">Not set</span>
					)}
				</output>
			</dd>
		</div>
	);
}

/** The four dates of the FULL request kept on the Ticket (SCR-DISC-02), two by two. */
export function TicketDatesGrid({ ticket }: { ticket: Ticket }) {
	return (
		<dl className="grid grid-cols-2 gap-x-6 gap-y-4">
			<DateItem
				id="pnl-disclosure-ticket-requested"
				label="Date of Request"
				value={ticket.DateDisclosureRequested}
			/>
			<DateItem
				id="pnl-disclosure-ticket-ready"
				label="Ready for Pickup"
				value={ticket.DateDisclosureReady}
			/>
			<DateItem
				id="pnl-disclosure-ticket-received"
				label="Date Received"
				value={ticket.DateDisclosureReceived}
			/>
			<DateItem
				id="pnl-disclosure-ticket-reviewed"
				label="Date Reviewed"
				value={ticket.DateDisclosureReviewed}
			/>
		</dl>
	);
}

interface Row {
	line: DisclosureTickets;
	type: "Full" | "Additional";
	requested: string | undefined;
	received: string | undefined;
	reviewed: string | undefined;
	disclosureId: string;
}

/** "Requests of Ticket": every request line of the ticket with its type and status. */
export function TicketRequestsTable({ ticketId }: { ticketId: string }) {
	const data = useDisclosureData();
	const rows: Row[] = data.lines
		.filter((l) => l.fkTicketID === ticketId)
		.flatMap((line) => {
			const d = data.disclosures.find((x) => x.id === line.fkDisclosureID);
			if (!d || d.ynDeleted) return [];
			return [
				{
					line,
					type: typeLabel(d),
					requested: d.ynAdditional ? line.DateRequested : d.DateRequested,
					received: d.ynAdditional ? line.DateReceived : undefined,
					reviewed: d.ynAdditional ? line.DateReviewed : undefined,
					disclosureId: d.id,
				},
			];
		});
	const columns: Column<Row>[] = [
		{
			id: "type",
			name: "Type",
			width: 112,
			isRowHeader: true,
			render: (r) => r.type,
		},
		{
			id: "line",
			name: "Line",
			width: 104,
			render: (r) => DisclosureTicketsLineStatusLabels[r.line.LineStatus],
		},
		{
			id: "requested",
			name: "Date of Request",
			render: (r) => <DateCell value={r.requested} />,
		},
		{
			id: "received",
			name: "Date Received",
			render: (r) => <DateCell value={r.received} />,
		},
		{
			id: "reviewed",
			name: "Date Reviewed",
			render: (r) => <DateCell value={r.reviewed} />,
		},
		{
			id: "open",
			name: "",
			width: 72,
			render: (r) => (
				<Link
					data-testid="disclosure-ticket-link-open"
					href={`/disclosure/${r.disclosureId}`}
				>
					Open
				</Link>
			),
		},
	];
	return (
		<DataTable
			aria-label="Requests of Ticket"
			columns={columns}
			data-testid="tbl-disclosure-ticket-requests"
			empty={<EmptyState title="This ticket is not on any request yet." />}
			getRowId={(r) => r.line.id}
			rowDataAttrs={(r) => ({
				"data-row": "disclosure-ticket-request",
				"data-line-id": r.line.id,
			})}
			rows={rows}
		/>
	);
}
