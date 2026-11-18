"use client";

import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { openSnapshot } from "@/entities/snap-shot";
import { useSession } from "@/shared/lib/session";
import {
	Badge,
	type Column,
	DataTable,
	DateCell,
	EmptyState,
	Link,
	MoneyCell,
	Mono,
	PageBody,
	PageHeader,
	type PageHeaderMoreItem,
	type SortDescriptor,
	StatusTabs,
} from "@/shared/ui";
import { type InvoiceRow, useInvoiceRows } from "@/widgets/billing-core";

type Filter = "all" | "issued" | "void";

function compare(a: InvoiceRow, b: InvoiceRow, column: string): number {
	if (column === "invoice-date")
		return (
			a.invoiceDate.localeCompare(b.invoiceDate) ||
			a.invoiceNumber - b.invoiceNumber
		);
	return a.invoiceNumber - b.invoiceNumber;
}

const columns: Column<InvoiceRow>[] = [
	{
		id: "invoice",
		name: "Invoice #",
		width: 112,
		isRowHeader: true,
		allowsSorting: true,
		render: (r) => (
			<Link
				data-testid="billing-invoices-link-invoice"
				href={`/billing/${r.ticketId}`}
			>
				<Mono>{r.invoiceNumber}</Mono>
			</Link>
		),
	},
	{
		id: "invoice-date",
		name: "Invoice Date",
		width: 136,
		allowsSorting: true,
		render: (r) => <DateCell value={r.invoiceDate} />,
	},
	{
		id: "client",
		name: "Client",
		render: (r) =>
			r.clientId ? (
				<Link
					className="block truncate"
					data-testid="billing-invoices-link-client"
					href={`/clients/${r.clientId}`}
				>
					{r.client}
				</Link>
			) : (
				r.client
			),
	},
	{
		id: "case-file",
		name: "Case File #",
		width: 120,
		render: (r) => (r.fileNumber === undefined ? "" : String(r.fileNumber)),
	},
	{
		id: "offence",
		name: "Offence #",
		width: 136,
		render: (r) => <Mono>{r.pot}</Mono>,
	},
	{
		id: "status",
		name: "Status",
		width: 104,
		render: (r) => (
			<Badge tone={r.status === "Void" ? "closed" : "open"}>{r.status}</Badge>
		),
	},
	{
		id: "total",
		name: "Total",
		width: 128,
		align: "right",
		render: (r) => <MoneyCell value={r.total} />,
	},
	{ id: "issued-by", name: "Issued By", width: 160, render: (r) => r.issuedBy },
];

/** Invoices issued, newest first (SCR-BIL-06): find one, reopen its PDF or go to the billing of its ticket. */
export default function BillingInvoicesPage() {
	const router = useRouter();
	const role = useSession()?.role;
	const all = useInvoiceRows();
	const [filter, setFilter] = useState<Filter>("all");
	const [query, setQuery] = useState("");
	const [sort, setSort] = useState<SortDescriptor>({
		column: "invoice",
		direction: "descending",
	});

	const counts = useMemo(
		() => ({
			all: all.length,
			issued: all.filter((r) => r.status === "Issued").length,
			void: all.filter((r) => r.status === "Void").length,
		}),
		[all],
	);
	const q = query.trim().toLowerCase();
	const rows = useMemo(() => {
		const filtered = all.filter(
			(r) =>
				(filter === "all" || r.status.toLowerCase() === filter) &&
				(!q ||
					String(r.invoiceNumber).includes(q) ||
					r.pot.toLowerCase().includes(q) ||
					String(r.fileNumber ?? "").includes(q) ||
					r.client.toLowerCase().includes(q)),
		);
		const dir = sort.direction === "ascending" ? 1 : -1;
		return [...filtered].sort(
			(a, b) => dir * compare(a, b, String(sort.column)),
		);
	}, [all, filter, q, sort]);

	const more: PageHeaderMoreItem[] =
		role === "ROLE-ADMIN"
			? [
					{
						id: "reports",
						label: "Reports",
						"data-testid": "billing-invoices-btn-reports",
						href: "/billing/reports",
					},
					{
						id: "auto-billing",
						label: "Auto-Billing",
						"data-testid": "billing-invoices-btn-auto-billing",
						href: "/billing/auto-billing",
					},
				]
			: [];

	const emptyTitle = query.trim()
		? `No invoice matches "${query.trim()}".`
		: filter === "all"
			? "No invoices have been issued yet."
			: `No ${filter} invoices.`;

	return (
		<PageBody data-testid="page-billing-invoices" fill>
			<PageHeader
				className="pt-0"
				more={more}
				moreTestId="billing-invoices-btn-more"
				title="Billing"
			/>
			<DataTable
				aria-label="Invoices"
				columns={columns}
				data-testid="tbl-billing-invoices"
				dependencies={[sort]}
				empty={
					<EmptyState data-testid="billing-invoices-empty" title={emptyTitle} />
				}
				fillHeight
				getRowId={(r) => r.id}
				onRowAction={(r) => router.push(`/billing/${r.ticketId}`)}
				onSortChange={setSort}
				rowActions={[
					{
						id: "open-billing",
						label: "Open Billing",
						onAction: (r) => router.push(`/billing/${r.ticketId}`),
					},
					{
						id: "view-pdf",
						label: "View PDF",
						onAction: (r) => openSnapshot(r.invoice.fkSnapshotID),
					},
				]}
				rowDataAttrs={(r) => ({
					"data-row": "invoice",
					"data-invoice-number": String(r.invoiceNumber),
				})}
				rows={rows}
				search={{
					value: query,
					onChange: setQuery,
					searchLabel: "Search",
					searchPlaceholder: "Invoice #, offence #, case file # or client",
				}}
				sortDescriptor={sort}
				toolbarStart={
					<StatusTabs
						aria-label="Status"
						data-testid="billing-invoices-tabs"
						items={[
							{ id: "all", label: "All", count: counts.all },
							{ id: "issued", label: "Issued", count: counts.issued },
							{ id: "void", label: "Void", count: counts.void },
						]}
						onSelectionChange={(id) => setFilter(id as Filter)}
						selectedKey={filter}
					/>
				}
			/>
		</PageBody>
	);
}
