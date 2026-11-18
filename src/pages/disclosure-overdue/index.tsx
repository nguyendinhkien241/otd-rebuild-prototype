"use client";

import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import {
	type OverdueRow,
	type QueuedRow,
	resendSplit,
	SendDialog,
	useDisclosureData,
	useOverdueRows,
	useQueuedRows,
} from "@/features/disclosure-flow";
import { localDate } from "@/shared/lib/format";
import { msg } from "@/shared/lib/messages";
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

const SORT_OPTIONS = [
	{ id: "requested", label: "Date of Request" },
	{ id: "court-date", label: "Court Date" },
	{ id: "client", label: "Client" },
	{ id: "icon", label: "ICON" },
];

const ticketHref = (r: OverdueRow) =>
	`/disclosure/cases/${r.caseId}?dialog=disclosure-ticket&ticket=${r.ticket.id}&returnTo=/disclosure/overdue`;

/** SCR-DISC-03: tickets whose request was sent and not answered; resend or open the ticket (REQ-DISC-13). */
export default function DisclosureOverdue() {
	const router = useRouter();
	const rows = useOverdueRows();
	const queued = useQueuedRows();
	const data = useDisclosureData();
	const [sortBy, setSortBy] = useState("requested");
	const [resending, setResending] = useState<string | null>(null);
	const today = localDate();

	const sorted = useMemo(() => {
		const by: Record<string, (a: OverdueRow, b: OverdueRow) => number> = {
			requested: (a, b) => a.requested.localeCompare(b.requested),
			"court-date": (a, b) =>
				(a.courtDate ?? "9999").localeCompare(b.courtDate ?? "9999"),
			client: (a, b) => a.client.localeCompare(b.client),
			icon: (a, b) => a.icon.localeCompare(b.icon),
		};
		return [...rows].sort(by[sortBy] ?? by.requested);
	}, [rows, sortBy]);

	const resend = (r: OverdueRow) => {
		const d = data.disclosures.find((x) => x.id === r.disclosureId);
		if (!d) return;
		const { eligible } = resendSplit({
			d,
			lines: data.lines,
			tickets: data.tickets,
		});
		if (eligible.length === 0) {
			toast.error(msg("MSG_DISC_E06"));
			return;
		}
		setResending(d.id);
	};

	const columns: Column<OverdueRow>[] = [
		{
			id: "client",
			name: "Client",
			width: 176,
			isRowHeader: true,
			render: (r) => r.client,
		},
		{
			id: "pot",
			name: "POT",
			width: 120,
			render: (r) => <Mono>{r.ticket.POT}</Mono>,
		},
		{ id: "court", name: "Court", wrap: true, render: (r) => r.court },
		{
			id: "court-date",
			name: "Court Date",
			width: 120,
			render: (r) => (
				<DateCell
					overdue={!!r.courtDate && r.courtDate < today}
					value={r.courtDate}
				/>
			),
		},
		{
			id: "requested",
			name: "Date of Request",
			width: 128,
			render: (r) => <DateCell value={r.requested} />,
		},
		{
			id: "days",
			name: "Days Since Request",
			width: 150,
			align: "right",
			render: (r) => <span className="tabular-nums">{r.days}</span>,
		},
		{ id: "type", name: "Type", width: 96, render: (r) => r.type },
	];

	const queuedColumns: Column<QueuedRow>[] = [
		{
			id: "client",
			name: "Client",
			width: 240,
			isRowHeader: true,
			render: (r) => r.client,
		},
		{ id: "pot", name: "POT", render: (r) => <Mono>{r.pot}</Mono> },
		{
			id: "trial-date",
			name: "Trial Date",
			width: 160,
			render: (r) => <DateCell value={r.trialDate} />,
		},
		{
			id: "send-by",
			name: "Send By",
			width: 160,
			render: (r) => <DateCell value={r.sendBy} />,
		},
	];

	return (
		<PageBody data-testid="page-disclosure-overdue">
			<PageHeader
				breadcrumbs={[
					{ label: "Disclosure", href: "/disclosure" },
					{ label: "Overdue" },
				]}
				secondary={[
					<Button
						data-testid="disclosure-overdue-btn-print"
						key="print"
						onPress={() => toast.info("Printing the list by ICON")}
						variant="secondary"
					>
						Print List by ICON
					</Button>,
				]}
				title="Overdue Disclosure"
			/>
			<div className="flex flex-col gap-10">
				<DataTable
					aria-label="Overdue Disclosure"
					columns={columns}
					data-testid="tbl-disclosure-overdue"
					empty={<EmptyState title="Nothing is overdue." />}
					getRowId={(r) => r.key}
					onRowAction={(r) => router.push(ticketHref(r))}
					rowActions={[
						{
							id: "resend",
							label: "Resend",
							onAction: resend,
						},
						{
							id: "open-ticket",
							label: "Open Ticket",
							onAction: (r) => router.push(ticketHref(r)),
						},
					]}
					rowDataAttrs={(r) => ({
						"data-row": "disclosure-overdue",
						"data-pot": r.ticket.POT,
					})}
					rows={sorted}
					toolbarStart={
						<div className="mb-2 w-80">
							<Select
								className="flex-row! items-center gap-3 [&>button]:flex-1 [&>label]:shrink-0 [&>label]:whitespace-nowrap"
								data-testid="select-disclosure-overdue-sort-by"
								label="Sort By"
								onSelectionChange={(k) => setSortBy(String(k ?? "requested"))}
								options={SORT_OPTIONS}
								selectedKey={sortBy}
							/>
						</div>
					}
				/>
				<section aria-labelledby="disclosure-queued-heading">
					<h2
						className="text-heading text-fg mb-3 font-semibold"
						id="disclosure-queued-heading"
					>
						Queued Reports
					</h2>
					<DataTable
						aria-label="Queued Reports"
						columns={queuedColumns}
						data-testid="tbl-disclosure-queued"
						empty={<EmptyState title="No reports are queued." />}
						getRowId={(r) => r.key}
						rowDataAttrs={(r) => ({
							"data-row": "disclosure-queued",
							"data-pot": r.pot,
						})}
						rows={queued}
					/>
				</section>
			</div>
			<SendDialog
				disclosureId={resending}
				mode="resend"
				onClose={() => setResending(null)}
			/>
		</PageBody>
	);
}
