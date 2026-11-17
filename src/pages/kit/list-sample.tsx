"use client";

import { Plus } from "lucide-react";
import { useMemo, useState } from "react";
import {
	Badge,
	Button,
	type Column,
	DataTable,
	DateCell,
	EmptyState,
	Link,
	MoneyCell,
	Mono,
	PageHeader,
	type SortDescriptor,
	StatusTabs,
	toast,
} from "@/shared/ui";
import { isOverdue, KIT_RECORDS, type KitRecord } from "./sample";
import { KitSection, PatternNote, Specimen } from "./section";

type Filter = "all" | "open" | "closed";

function compare(a: KitRecord, b: KitRecord, column: string): number {
	switch (column) {
		case "next":
			return (a.nextCourtDate ?? "9999").localeCompare(
				b.nextCourtDate ?? "9999",
			);
		case "fee":
			return (a.totalFee ?? -1) - (b.totalFee ?? -1);
		case "owing":
			return a.balanceOwing - b.balanceOwing;
		default:
			return Number(a.fileNumber) - Number(b.fileNumber);
	}
}

export const kitColumns: Column<KitRecord>[] = [
	{
		id: "file",
		name: "File #",
		width: 104,
		isRowHeader: true,
		allowsSorting: true,
		render: (r) => (
			<Link data-testid="kit-list-link-file" href="/_kit#kit-overview">
				<Mono>{r.fileNumber}</Mono>
			</Link>
		),
	},
	{ id: "client", name: "Client", width: 200, render: (r) => r.client },
	{
		id: "status",
		name: "Status",
		width: 104,
		render: (r) => (
			<Badge tone={r.status === "Open" ? "open" : "closed"}>{r.status}</Badge>
		),
	},
	{ id: "court", name: "Court", render: (r) => r.court },
	{
		id: "next",
		name: "Next Court Date",
		width: 160,
		allowsSorting: true,
		render: (r) => (
			<DateCell
				overdue={r.status === "Open" && isOverdue(r.nextCourtDate)}
				value={r.nextCourtDate}
			/>
		),
	},
	{
		id: "fee",
		name: "Total Fee",
		width: 128,
		align: "right",
		allowsSorting: true,
		render: (r) => <MoneyCell value={r.totalFee} />,
	},
	{
		id: "owing",
		name: "Balance Owing",
		width: 144,
		align: "right",
		allowsSorting: true,
		render: (r) => <MoneyCell owing value={r.balanceOwing} />,
	},
];

/** Pattern "Danh sách": header (1 primary, 1 secondary, more), status tabs with counts left and search right
 *  on one row, 25 rows per page, whole-row click, row menu, empty variant. */
export function KitListSample() {
	const [filter, setFilter] = useState<Filter>("all");
	const [query, setQuery] = useState("");
	const [sort, setSort] = useState<SortDescriptor>({
		column: "file",
		direction: "descending",
	});

	const counts = useMemo(
		() => ({
			all: KIT_RECORDS.length,
			open: KIT_RECORDS.filter((r) => r.status === "Open").length,
			closed: KIT_RECORDS.filter((r) => r.status === "Closed").length,
		}),
		[],
	);
	const q = query.trim().toLowerCase();
	const rows = useMemo(() => {
		const filtered = KIT_RECORDS.filter(
			(r) =>
				(filter === "all" || r.status.toLowerCase() === filter) &&
				(!q || r.fileNumber.includes(q) || r.client.toLowerCase().includes(q)),
		);
		const dir = sort.direction === "ascending" ? 1 : -1;
		return [...filtered].sort(
			(a, b) => dir * compare(a, b, String(sort.column)),
		);
	}, [filter, q, sort]);

	return (
		<KitSection
			id="kit-list"
			note="Pattern: list page. The table sits on hairlines (no card); status tabs left and search right on one row; money right-aligned and tabular, owing in danger; overdue dates in danger; whole row opens the record; row actions in ⋯."
			title="List pattern"
		>
			<PatternNote>Sample page</PatternNote>
			<PageHeader
				className="pt-0"
				more={[
					{
						id: "deleted",
						label: "Deleted records",
						"data-testid": "kit-list-btn-deleted",
						onAction: () => {},
					},
					{
						id: "report",
						label: "Aging report",
						"data-testid": "kit-list-btn-report",
						onAction: () => {},
					},
				]}
				moreTestId="kit-list-btn-more"
				primary={
					<Button
						data-testid="kit-list-btn-new"
						onPress={() => toast.info("New record")}
						variant="primary"
					>
						<Plus aria-hidden="true" className="-ml-1 size-4" strokeWidth={2} />
						New record
					</Button>
				}
				secondary={[
					<Button
						data-testid="kit-list-btn-export"
						key="export"
						variant="secondary"
					>
						Export
					</Button>,
				]}
				title="Records"
			/>
			<DataTable
				aria-label="Records"
				columns={kitColumns}
				data-testid="tbl-kit-records"
				dependencies={[sort]}
				empty={
					<EmptyState
						data-testid="kit-records-empty"
						title={`No record matches "${query.trim()}".`}
					/>
				}
				getRowId={(r) => r.id}
				onRowAction={(r) => toast.info(`Open ${r.fileNumber}`)}
				onSortChange={setSort}
				rowActions={[
					{
						id: "open",
						label: "Open",
						onAction: (r) => toast.info(`Open ${r.fileNumber}`),
					},
					{
						id: "close",
						label: "Close File",
						isHidden: (r) => r.status === "Closed",
						onAction: (r) => toast.info(`Close ${r.fileNumber}`),
					},
					{
						id: "reopen",
						label: "Reopen",
						isHidden: (r) => r.status === "Open",
						onAction: (r) => toast.info(`Reopen ${r.fileNumber}`),
					},
				]}
				rowDataAttrs={(r) => ({
					"data-row": "record",
					"data-file-number": r.fileNumber,
				})}
				rows={rows}
				search={{
					value: query,
					onChange: setQuery,
					searchLabel: "Search",
					searchPlaceholder: "File # or client name",
				}}
				sortDescriptor={sort}
				toolbarStart={
					<StatusTabs
						aria-label="Status"
						data-testid="kit-records-tabs"
						items={[
							{ id: "all", label: "All", count: counts.all },
							{ id: "open", label: "Open", count: counts.open },
							{ id: "closed", label: "Closed", count: counts.closed },
						]}
						onSelectionChange={(id) => setFilter(id as Filter)}
						selectedKey={filter}
					/>
				}
			/>

			<div className="mt-12 grid grid-cols-3 gap-8">
				<Specimen
					className="col-span-3"
					label="Empty list (the header already has the primary, so this button is secondary)"
				>
					<DataTable
						aria-label="Records (empty)"
						columns={kitColumns.slice(0, 4)}
						data-testid="tbl-kit-empty"
						empty={
							<EmptyState
								action={
									<Button data-testid="kit-empty-btn-new" variant="secondary">
										New record
									</Button>
								}
								description="Records you create appear here, newest first."
								title="No records yet"
							/>
						}
						getRowId={(r) => r.id}
						rows={[]}
					/>
				</Specimen>
				<Specimen label="Loading">
					<DataTable
						aria-label="Records (loading)"
						columns={kitColumns.slice(0, 2)}
						data-testid="tbl-kit-loading"
						getRowId={(r) => r.id}
						isLoading
						rows={[]}
					/>
				</Specimen>
				<Specimen className="col-span-2" label="Error">
					<DataTable
						aria-label="Records (error)"
						columns={kitColumns.slice(0, 3)}
						data-testid="tbl-kit-error"
						error="Records could not be loaded. Try again."
						getRowId={(r) => r.id}
						rows={[]}
					/>
				</Specimen>
			</div>
		</KitSection>
	);
}
