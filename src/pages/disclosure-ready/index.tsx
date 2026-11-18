"use client";

import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import {
	type ReadyRow,
	type TicketAction,
	TicketActionDialogs,
	useReadyRows,
} from "@/features/disclosure-flow";
import { localDate } from "@/shared/lib/format";
import {
	Button,
	type Column,
	DataTable,
	DateCell,
	EmptyState,
	Mono,
	PageBody,
	PageHeader,
	Select,
	toast,
} from "@/shared/ui";

const ticketHref = (r: ReadyRow) =>
	`/disclosure/cases/${r.caseId}?dialog=disclosure-ticket&ticket=${r.ticket.id}&returnTo=/disclosure/ready`;

/** SCR-DISC-04: tickets whose disclosure is ready to pick up, filtered by court (REQ-DISC-14). */
export default function DisclosureReady() {
	const router = useRouter();
	const rows = useReadyRows();
	const [court, setCourt] = useState("all");
	const [action, setAction] = useState<TicketAction | null>(null);
	const today = localDate();

	const courts = useMemo(
		() => [...new Set(rows.map((r) => r.court).filter(Boolean))].sort(),
		[rows],
	);
	const shown = rows.filter((r) => court === "all" || r.court === court);

	const columns: Column<ReadyRow>[] = [
		{
			id: "client",
			name: "Client",
			width: 200,
			isRowHeader: true,
			render: (r) => r.client,
		},
		{
			id: "pot",
			name: "POT",
			width: 136,
			render: (r) => <Mono>{r.ticket.POT}</Mono>,
		},
		{ id: "court", name: "Court Name", wrap: true, render: (r) => r.court },
		{
			id: "court-date",
			name: "Court Date",
			width: 136,
			render: (r) => (
				<DateCell
					overdue={!!r.courtDate && r.courtDate < today}
					value={r.courtDate}
				/>
			),
		},
		{
			id: "ready",
			name: "Ready for Pickup",
			width: 160,
			render: (r) => <DateCell value={r.ready} />,
		},
	];

	return (
		<PageBody data-testid="page-disclosure-ready" fill>
			<PageHeader
				breadcrumbs={[
					{ label: "Disclosure", href: "/disclosure" },
					{ label: "Ready for Pickup" },
				]}
				secondary={[
					<Button
						data-testid="disclosure-ready-btn-print"
						key="print"
						onPress={() => toast.info("Printing the report")}
						variant="secondary"
					>
						Print Report
					</Button>,
				]}
				title="Disclosure Ready for Pickup"
			/>
			<DataTable
				aria-label="Disclosure Ready for Pickup"
				columns={columns}
				data-testid="tbl-disclosure-ready"
				empty={
					<EmptyState
						action={
							rows.length === 0 ? undefined : (
								<Button
									data-testid="disclosure-ready-empty-btn-clear"
									onPress={() => setCourt("all")}
									variant="secondary"
								>
									Clear filters
								</Button>
							)
						}
						title={
							rows.length === 0
								? "Nothing is ready for pickup."
								: "No ticket is ready at this court."
						}
					/>
				}
				fillHeight
				getRowId={(r) => r.key}
				onRowAction={(r) => router.push(ticketHref(r))}
				rowActions={[
					{
						id: "received",
						label: "Mark as Received",
						onAction: (r) =>
							setAction({
								kind: "received",
								target: { ticketId: r.ticket.id },
							}),
					},
					{
						id: "open-ticket",
						label: "Open Ticket",
						onAction: (r) => router.push(ticketHref(r)),
					},
				]}
				rowDataAttrs={(r) => ({
					"data-row": "disclosure-ready",
					"data-pot": r.ticket.POT,
				})}
				rows={shown}
				toolbarStart={
					<div className="mb-2 w-[28rem]">
						<Select
							className="flex-row! items-center gap-3 [&>button]:flex-1 [&>label]:shrink-0 [&>label]:whitespace-nowrap"
							data-testid="select-disclosure-ready-court"
							label="Court"
							onSelectionChange={(k) => setCourt(String(k ?? "all"))}
							options={[
								{ id: "all", label: "All courts" },
								...courts.map((c) => ({ id: c, label: c })),
							]}
							selectedKey={court}
						/>
					</div>
				}
			/>
			<TicketActionDialogs action={action} onClose={() => setAction(null)} />
		</PageBody>
	);
}
