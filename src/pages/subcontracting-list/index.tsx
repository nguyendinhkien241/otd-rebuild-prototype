"use client";

import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { historyRows, useAuditEntries } from "@/entities/audit-entry";
import { useUsers } from "@/entities/user";
import {
	type PaymentRow,
	PaymentStatusBadge,
	usePaymentRows,
} from "@/features/subcontracting-flow";
import { useSession } from "@/shared/lib/session";
import { useDialogParam } from "@/shared/lib/use-dialog-param";
import {
	type Column,
	DataTable,
	DateCell,
	EmptyState,
	HistoryDialog,
	Link,
	MoneyCell,
	Mono,
	PageBody,
	PageHeader,
	type SortDescriptor,
	StatusTabs,
} from "@/shared/ui";
import { PaymentsDialog } from "./ui/payments-dialog";

type StatusFilter = "all" | "unpaid" | "paid" | "voided" | "deleted";

const FILTER_STATUS: Record<
	Exclude<StatusFilter, "all">,
	PaymentRow["status"]
> = {
	unpaid: "Unpaid",
	paid: "Paid",
	voided: "Voided",
	deleted: "Deleted with ticket",
};

function compare(a: PaymentRow, b: PaymentRow, column: string): number {
	switch (column) {
		case "ticket":
			return a.pot.localeCompare(b.pot);
		case "client":
			return a.client.localeCompare(b.client);
		case "agent-company":
			return a.agentCompany.localeCompare(b.agentCompany);
		case "amount":
			return a.payment.Amount - b.payment.Amount;
		case "date-paid":
			return (a.payment.DatePaid ?? "").localeCompare(b.payment.DatePaid ?? "");
		default:
			return 0;
	}
}

/** Subcontracting: every sub payment of every ticket; the whole row opens its payments (SCR-SUB-04). */
export default function SubcontractingListPage() {
	const router = useRouter();
	const session = useSession();
	const isAdmin = session?.role === "ROLE-ADMIN";
	const users = useUsers();
	const audit = useAuditEntries();
	const all = usePaymentRows();
	const dialog = useDialogParam("subcontracting-payments", {
		clear: ["ticket", "returnTo"],
	});

	const [status, setStatus] = useState<StatusFilter>("all");
	const [query, setQuery] = useState("");
	const [sort, setSort] = useState<SortDescriptor | undefined>(undefined);
	const [history, setHistory] = useState<PaymentRow | null>(null);

	const counts = useMemo(
		() => ({
			all: all.length,
			unpaid: all.filter((r) => r.status === "Unpaid").length,
			paid: all.filter((r) => r.status === "Paid").length,
			voided: all.filter((r) => r.status === "Voided").length,
			deleted: all.filter((r) => r.status === "Deleted with ticket").length,
		}),
		[all],
	);
	const q = query.trim().toLowerCase();
	const rows = useMemo(() => {
		const filtered = all.filter(
			(r) =>
				(status === "all" || r.status === FILTER_STATUS[status]) &&
				(!q ||
					r.pot.toLowerCase().includes(q) ||
					r.client.toLowerCase().includes(q) ||
					r.agentCompany.toLowerCase().includes(q) ||
					(r.payment.ChequeNumber ?? "").toLowerCase().includes(q)),
		);
		if (!sort) return filtered;
		const dir = sort.direction === "ascending" ? 1 : -1;
		return [...filtered].sort(
			(a, b) => dir * compare(a, b, String(sort.column)),
		);
	}, [all, status, q, sort]);

	const open = (r: PaymentRow) => dialog.openWith({ ticket: r.ticketId });

	const columns: Column<PaymentRow>[] = [
		{
			id: "ticket",
			name: "Ticket",
			width: 112,
			isRowHeader: true,
			allowsSorting: true,
			render: (r) => (
				<Link
					data-testid="subcontracting-payments-link-ticket"
					onPress={() => open(r)}
				>
					<Mono>{r.pot}</Mono>
				</Link>
			),
		},
		{
			id: "client",
			name: "Client",
			allowsSorting: true,
			render: (r) =>
				r.clientId ? (
					<Link
						className="block truncate"
						data-testid="subcontracting-payments-link-client"
						href={`/clients/${r.clientId}`}
					>
						{r.client}
					</Link>
				) : (
					r.client
				),
		},
		{
			id: "agent-company",
			name: "Agent Company",
			allowsSorting: true,
			render: (r) => r.agentCompany,
		},
		{
			id: "amount",
			name: "Amount",
			width: 104,
			align: "right",
			allowsSorting: true,
			render: (r) => <MoneyCell value={r.payment.Amount} />,
		},
		{
			id: "date-paid",
			name: "Date Paid",
			width: 112,
			allowsSorting: true,
			render: (r) => <DateCell value={r.payment.DatePaid} />,
		},
		{
			id: "cheque-number",
			name: "Cheque Number",
			width: 128,
			render: (r) => r.payment.ChequeNumber ?? "",
		},
		{
			id: "status",
			name: "Status",
			width: 140,
			render: (r) => <PaymentStatusBadge status={r.status} />,
		},
	];

	const emptyTitle = q
		? `No sub payment matches "${query.trim()}".`
		: all.length === 0
			? "No sub payments yet."
			: "No sub payment matches the filters.";

	return (
		<PageBody data-testid="page-subcontracting-list" fill>
			<PageHeader
				className="pt-0"
				more={
					isAdmin
						? [
								{
									id: "reports",
									label: "Reports",
									"data-testid": "subcontracting-list-btn-reports",
									href: "/subcontracting/reports",
								},
							]
						: []
				}
				moreTestId="subcontracting-list-btn-more"
				title="Subcontracting"
			/>
			<DataTable
				aria-label="Sub payments"
				columns={columns}
				data-testid="tbl-subcontracting-payments"
				dependencies={[sort]}
				empty={
					<EmptyState
						data-testid="subcontracting-payments-empty"
						description={
							all.length === 0
								? "Payments are recorded from a ticket's Sub Contract Fee."
								: undefined
						}
						title={emptyTitle}
					/>
				}
				fillHeight
				getRowId={(r) => r.id}
				onRowAction={open}
				onSortChange={setSort}
				rowActions={[
					{
						id: "payments",
						label: "Payments",
						onAction: open,
					},
					{
						id: "sub-contracting",
						label: "Sub Contracting",
						onAction: (r) => router.push(`/subcontracting/${r.caseId}`),
					},
					{
						id: "history",
						label: "History",
						isHidden: () => !isAdmin,
						onAction: setHistory,
					},
				]}
				rowDataAttrs={(r) => ({
					"data-row": "sub-payment",
					"data-sub-payment-id": r.id,
				})}
				rows={rows}
				search={{
					value: query,
					onChange: setQuery,
					searchLabel: "Search",
					searchPlaceholder: "Ticket, client, company or cheque",
				}}
				sortDescriptor={sort}
				toolbarStart={
					<StatusTabs
						aria-label="Status"
						data-testid="subcontracting-list-tabs"
						items={[
							{ id: "all", label: "All", count: counts.all },
							{
								id: "unpaid",
								label: "Unpaid",
								count: counts.unpaid,
								tone: "warning",
							},
							{ id: "paid", label: "Paid", count: counts.paid },
							{ id: "voided", label: "Voided", count: counts.voided },
							{
								id: "deleted",
								label: "Deleted with ticket",
								count: counts.deleted,
							},
						]}
						onSelectionChange={(id) => setStatus(id as StatusFilter)}
						selectedKey={status}
					/>
				}
			/>
			<PaymentsDialog />
			<HistoryDialog
				isOpen={history !== null}
				onOpenChange={(open) => {
					if (!open) setHistory(null);
				}}
				rows={
					history
						? historyRows(audit, {
								entity: "SubPayment",
								recordIds: [history.id],
								userName: (id) =>
									users.find((u) => u.id === id)?.FullName ?? "",
							})
						: []
				}
				slug="subcontracting-history"
				title={history ? `Payment History: ${history.pot}` : "Payment History"}
			/>
		</PageBody>
	);
}
