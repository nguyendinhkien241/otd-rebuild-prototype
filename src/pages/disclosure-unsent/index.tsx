"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import {
	CancelRequestDialog,
	PotList,
	type UnsentRow,
	useUnsentRows,
} from "@/features/disclosure-flow";
import {
	type Column,
	DataTable,
	DateCell,
	EmptyState,
	Link,
	Mono,
	PageBody,
	PageHeader,
} from "@/shared/ui";

/** SCR-DISC-05: requests that were created but not marked as sent (REQ-DISC-15). */
export default function DisclosureUnsent() {
	const router = useRouter();
	const rows = useUnsentRows();
	const [cancelling, setCancelling] = useState<string | null>(null);

	const columns: Column<UnsentRow>[] = [
		{
			id: "client",
			name: "Client",
			width: 208,
			isRowHeader: true,
			render: (r) => (
				<Link
					data-testid="disclosure-unsent-link-client"
					href={`/disclosure/${r.id}`}
				>
					{r.client}
				</Link>
			),
		},
		{
			id: "case",
			name: "Case",
			width: 96,
			render: (r) => <Mono>{r.fileNumber}</Mono>,
		},
		{ id: "type", name: "Type", width: 112, render: (r) => r.type },
		{
			id: "tickets",
			name: "Tickets",
			wrap: true,
			render: (r) => <PotList pots={r.pots} />,
		},
		{
			id: "created",
			name: "Created",
			width: 136,
			render: (r) => <DateCell value={r.created} />,
		},
		{
			id: "pdf",
			name: "PDF",
			width: 80,
			render: (r) => (r.hasPdf ? "Yes" : "No"),
		},
	];

	return (
		<PageBody data-testid="page-disclosure-unsent" fill>
			<PageHeader
				breadcrumbs={[
					{ label: "Disclosure", href: "/disclosure" },
					{ label: "Unsent" },
				]}
				title="Unsent Requests"
			/>
			<DataTable
				aria-label="Unsent Requests"
				columns={columns}
				data-testid="tbl-disclosure-unsent"
				empty={<EmptyState title="No unsent requests." />}
				fillHeight
				getRowId={(r) => r.id}
				onRowAction={(r) => router.push(`/disclosure/${r.id}`)}
				rowActions={[
					{
						id: "open",
						label: "Open",
						onAction: (r) => router.push(`/disclosure/${r.id}`),
					},
					{
						id: "cancel",
						label: "Cancel Request",
						danger: true,
						onAction: (r) => setCancelling(r.id),
					},
				]}
				rowDataAttrs={(r) => ({
					"data-row": "disclosure-unsent",
					"data-disclosure-id": r.id,
				})}
				rows={rows}
			/>
			<CancelRequestDialog
				disclosureId={cancelling}
				onClose={() => setCancelling(null)}
			/>
		</PageBody>
	);
}
