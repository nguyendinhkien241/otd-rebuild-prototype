"use client";

import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import {
	CancelRequestDialog,
	PotList,
	type RequestRow,
	RequestStatusBadge,
	resendSplit,
	SendDialog,
	useDisclosureData,
	useOverdueRows,
	useReadyRows,
	useRequestRows,
	useUnsentRows,
} from "@/features/disclosure-flow";
import { msg } from "@/shared/lib/messages";
import { useDialogParam } from "@/shared/lib/use-dialog-param";
import {
	Button,
	type Column,
	CountChip,
	DataTable,
	DateCell,
	EmptyState,
	Link,
	Mono,
	PageBody,
	PageHeader,
	Select,
	type SortDescriptor,
	StatusTabs,
	toast,
} from "@/shared/ui";
import { AffidavitDialog } from "./ui/affidavit-dialog";

type StatusFilter = "all" | "unsent" | "sent" | "cancelled";

const TYPE_OPTIONS = [
	{ id: "all", label: "All" },
	{ id: "full", label: "Full" },
	{ id: "additional", label: "Additional" },
];

function compare(a: RequestRow, b: RequestRow, column: string): number {
	if (column === "date-sent")
		return (a.dateSent ?? "").localeCompare(b.dateSent ?? "");
	return a.created.localeCompare(b.created);
}

/** SCR-DISC-09: find a request, open it, resend or cancel it; links to the three queues. */
export default function DisclosureList() {
	const router = useRouter();
	const rows = useRequestRows();
	const data = useDisclosureData();
	const overdue = useOverdueRows().length;
	const ready = useReadyRows().length;
	const unsent = useUnsentRows().length;
	const affidavit = useDialogParam("disclosure-affidavit", {
		clear: ["mode", "client"],
	});
	const [tab, setTab] = useState<StatusFilter>("all");
	const [type, setType] = useState("all");
	const [query, setQuery] = useState("");
	const [sort, setSort] = useState<SortDescriptor>({
		column: "created",
		direction: "descending",
	});
	const [resending, setResending] = useState<string | null>(null);
	const [cancelling, setCancelling] = useState<string | null>(null);

	const counts = useMemo(
		() => ({
			all: rows.length,
			unsent: rows.filter((r) => r.status === "Unsent").length,
			sent: rows.filter((r) => r.status === "Sent").length,
			cancelled: rows.filter((r) => r.status === "Cancelled").length,
		}),
		[rows],
	);

	const q = query.trim().toLowerCase();
	const shown = useMemo(() => {
		const dir = sort.direction === "ascending" ? 1 : -1;
		return rows
			.filter(
				(r) =>
					(tab === "all" || r.status.toLowerCase() === tab) &&
					(type === "all" || r.type.toLowerCase() === type) &&
					(!q ||
						r.client.toLowerCase().includes(q) ||
						r.fileNumber.includes(q) ||
						r.pots.toLowerCase().includes(q)),
			)
			.sort((a, b) => dir * compare(a, b, String(sort.column)));
	}, [rows, tab, type, q, sort]);

	const openResend = (r: RequestRow) => {
		const { eligible } = resendSplit({
			d: r.disclosure,
			lines: data.lines,
			tickets: data.tickets,
		});
		if (eligible.length === 0) {
			toast.error(msg("MSG_DISC_E06"));
			return;
		}
		setResending(r.id);
	};

	const columns: Column<RequestRow>[] = [
		{
			id: "client",
			name: "Client",
			width: 208,
			isRowHeader: true,
			render: (r) => (
				<Link
					data-testid="disclosure-requests-link-client"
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
			id: "status",
			name: "Status",
			width: 112,
			render: (r) => <RequestStatusBadge status={r.status} />,
		},
		{
			id: "date-sent",
			name: "Date Sent",
			width: 136,
			allowsSorting: true,
			render: (r) => <DateCell value={r.dateSent} />,
		},
		{
			id: "created",
			name: "Created",
			width: 136,
			allowsSorting: true,
			render: (r) => <DateCell value={r.created} />,
		},
		{
			id: "pdf",
			name: "PDF",
			width: 80,
			render: (r) => (r.hasPdf ? "Yes" : "No"),
		},
	];

	const emptyAll = rows.length === 0;

	return (
		<PageBody data-testid="page-disclosure-list" fill>
			<PageHeader
				more={[
					{
						id: "affidavit-multiple",
						label: "Disclosure Affidavit for Multiple Faxed Requests",
						"data-testid": "disclosure-list-btn-affidavit-multiple",
						onAction: () => affidavit.openWith({ mode: "multiple" }),
					},
				]}
				moreTestId="disclosure-list-btn-more"
				primary={
					<Button
						data-testid="disclosure-list-btn-affidavit"
						onPress={affidavit.open}
						variant="primary"
					>
						Disclosure Affidavit
					</Button>
				}
				status={
					<nav
						aria-label="Disclosure queues"
						className="text-body ml-4 flex items-center gap-6"
					>
						<span className="flex items-center gap-2">
							<Link
								data-testid="disclosure-list-link-overdue"
								href="/disclosure/overdue"
							>
								Overdue
							</Link>
							<CountChip
								count={overdue}
								data-testid="disclosure-list-count-overdue"
								tone="danger"
							/>
						</span>
						<span className="flex items-center gap-2">
							<Link
								data-testid="disclosure-list-link-ready"
								href="/disclosure/ready"
							>
								Ready for Pickup
							</Link>
							<CountChip
								count={ready}
								data-testid="disclosure-list-count-ready"
								tone="brand"
							/>
						</span>
						<span className="flex items-center gap-2">
							<Link
								data-testid="disclosure-list-link-unsent"
								href="/disclosure/unsent"
							>
								Unsent requests
							</Link>
							<CountChip
								count={unsent}
								data-testid="disclosure-list-count-unsent"
								tone="warning"
							/>
						</span>
					</nav>
				}
				title="Disclosure"
			/>
			<DataTable
				aria-label="Disclosure Requests"
				columns={columns}
				data-testid="tbl-disclosure-requests"
				dependencies={[sort, tab, type]}
				empty={
					emptyAll ? (
						<EmptyState
							data-testid="disclosure-requests-empty"
							description="Requests are created from a case."
							title="No disclosure requests yet."
						/>
					) : (
						<EmptyState
							action={
								<Button
									data-testid="disclosure-requests-empty-btn-clear"
									onPress={() => {
										setTab("all");
										setType("all");
										setQuery("");
									}}
									variant="secondary"
								>
									Clear filters
								</Button>
							}
							data-testid="disclosure-requests-empty"
							title="No request matches your filters."
						/>
					)
				}
				fillHeight
				getRowId={(r) => r.id}
				onRowAction={(r) => router.push(`/disclosure/${r.id}`)}
				onSortChange={setSort}
				rowActions={[
					{
						id: "open",
						label: "Open",
						onAction: (r) => router.push(`/disclosure/${r.id}`),
					},
					{
						id: "resend",
						label: "Resend",
						isDisabled: (r) => r.status !== "Sent",
						disabledReason: () => "This request has not been sent yet.",
						onAction: openResend,
					},
					{
						id: "cancel",
						label: "Cancel Request",
						danger: true,
						isDisabled: (r) => r.status !== "Unsent",
						disabledReason: () =>
							"A sent request cannot be cancelled. Cancel its tickets instead.",
						onAction: (r) => setCancelling(r.id),
					},
				]}
				rowDataAttrs={(r) => ({
					"data-row": "disclosure-request",
					"data-disclosure-id": r.id,
				})}
				rows={shown}
				search={{
					value: query,
					onChange: setQuery,
					searchLabel: "Search",
					searchPlaceholder: "Client, file # or POT",
				}}
				sortDescriptor={sort}
				toolbarStart={
					<div className="flex items-end gap-6">
						<StatusTabs
							aria-label="Status"
							data-testid="disclosure-list-tabs"
							items={[
								{ id: "all", label: "All", count: counts.all },
								{
									id: "unsent",
									label: "Unsent",
									count: counts.unsent,
									tone: "warning",
								},
								{ id: "sent", label: "Sent", count: counts.sent },
								{
									id: "cancelled",
									label: "Cancelled",
									count: counts.cancelled,
								},
							]}
							onSelectionChange={(id) => setTab(id as StatusFilter)}
							selectedKey={tab}
						/>
						<div className="mb-2 w-60">
							<Select
								className="flex-row! items-center gap-3 [&>button]:flex-1 [&>label]:shrink-0 [&>label]:whitespace-nowrap"
								data-testid="select-disclosure-list-type"
								label="Type"
								onSelectionChange={(k) => setType(String(k ?? "all"))}
								options={TYPE_OPTIONS}
								selectedKey={type}
							/>
						</div>
					</div>
				}
			/>
			<AffidavitDialog
				isOpen={affidavit.isOpen}
				onOpenChange={affidavit.onOpenChange}
			/>
			<SendDialog
				disclosureId={resending}
				mode="resend"
				onClose={() => setResending(null)}
			/>
			<CancelRequestDialog
				disclosureId={cancelling}
				onClose={() => setCancelling(null)}
			/>
		</PageBody>
	);
}
