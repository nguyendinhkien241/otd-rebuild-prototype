"use client";

import { Ban, HandCoins, ReceiptText } from "lucide-react";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { useCosts } from "@/entities/cost";
import { openSnapshot } from "@/entities/snap-shot";
import { useTicketBillables } from "@/entities/ticket-billable";
import { formatMoney, localDate } from "@/shared/lib/format";
import { useSession } from "@/shared/lib/session";
import { owingByTicket } from "@/shared/lib/ticket-money";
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
	StatStrip,
	StatTile,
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

const invoices = (n: number) => `${n} ${n === 1 ? "invoice" : "invoices"}`;

/** Three figures above the tabs (v5): what was issued this month (Invoice.InvoiceDate, total by `invoiceTotal`,
 *  BR-BIL-15), voided invoices (Invoice.Status, BR-BIL-11), and what is still owing on tickets that have an issued
 *  invoice (`owingByTicket`, REQ-BIL-09): the money to chase, so that tile is the emphasised one. */
function BillingSummary({ rows }: { rows: InvoiceRow[] }) {
	const fees = useTicketBillables();
	const costs = useCosts();
	const month = localDate().slice(0, 7);
	const issued = rows.filter((r) => r.status === "Issued");
	const issuedThisMonth = issued.filter(
		(r) => r.invoiceDate.slice(0, 7) === month,
	);
	const voided = rows.filter((r) => r.status === "Void");
	const owing = useMemo(() => {
		const byTicket = owingByTicket(fees, costs);
		const ids = new Set(issued.map((r) => r.ticketId));
		let sum = 0;
		let withOwing = 0;
		for (const id of ids) {
			const v = byTicket.get(id) ?? 0;
			if (v > 0) {
				sum += v;
				withOwing += 1;
			}
		}
		return { sum, withOwing };
	}, [fees, costs, issued]);
	return (
		<StatStrip
			aria-label="Invoice totals"
			columns={3}
			data-testid="pnl-billing-invoices-summary"
		>
			<StatTile
				data-testid="pnl-billing-invoices-summary-issued-month"
				hint={invoices(issuedThisMonth.length)}
				icon={<ReceiptText strokeWidth={1.75} />}
				label="Issued this month"
				size="sm"
				tone="brand"
				value={formatMoney(
					issuedThisMonth.reduce((s, r) => s + (r.total ?? 0), 0),
				)}
			/>
			<StatTile
				count={owing.withOwing}
				data-testid="pnl-billing-invoices-summary-owing"
				emphasis
				hint={
					owing.withOwing > 0
						? `${owing.withOwing} ${owing.withOwing === 1 ? "ticket" : "tickets"} with a balance`
						: "Nothing owing"
				}
				icon={<HandCoins strokeWidth={1.75} />}
				label="Owing on issued tickets"
				size="sm"
				tone="danger"
				value={formatMoney(owing.sum)}
			/>
			<StatTile
				data-testid="pnl-billing-invoices-summary-void"
				hint="Not counted in totals"
				icon={<Ban strokeWidth={1.75} />}
				label="Void invoices"
				size="sm"
				tone="neutral"
				value={String(voided.length)}
			/>
		</StatStrip>
	);
}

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
			>
				<BillingSummary rows={all} />
			</PageHeader>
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
