"use client";

import { Plus } from "lucide-react";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { type Case, CaseStatusValues } from "@/entities/case";
import { clientTableName } from "@/entities/client";
import {
	type CaseMoneyRow,
	caseHref,
	letterTemplatesHref,
	useCaseLookups,
	useCaseMoneyMap,
	useCloseReopenCase,
	useVisibleCases,
	watchListHref,
} from "@/features/cases-core";
import { localDate } from "@/shared/lib/format";
import { useSession } from "@/shared/lib/session";
import { useDialogParam } from "@/shared/lib/use-dialog-param";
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
	PageBody,
	PageHeader,
	type PageHeaderMoreItem,
	type SortDescriptor,
	StatusTabs,
} from "@/shared/ui";
import { CasesCreateDialog } from "@/widgets/cases-create";
import { CasesQuickViewDialog } from "@/widgets/cases-quick-view";

type Filter = "all" | "open" | "closed";

interface Row {
	id: string;
	kase: Case;
	client: string;
	court: string;
	money: CaseMoneyRow | undefined;
}

function compare(a: Row, b: Row, column: string): number {
	switch (column) {
		case "1st-appearance-date":
			return (a.kase["1stApp"] ?? "9999").localeCompare(
				b.kase["1stApp"] ?? "9999",
			);
		case "total-fee":
			return (a.kase.FeeTotal ?? -1) - (b.kase.FeeTotal ?? -1);
		case "balance-owing":
			return (a.money?.owing ?? 0) - (b.money?.owing ?? 0);
		case "date-opened":
			return a.kase.DateOpened.localeCompare(b.kase.DateOpened);
		default:
			return a.kase.FileNumber - b.kase.FileNumber;
	}
}

/** `/cases` (SCR-CASE-15): all Cases with status tabs and a search by File # or Closed File #. */
export default function CasesListPage() {
	const router = useRouter();
	const role = useSession()?.role;
	const cases = useVisibleCases();
	const lookups = useCaseLookups();
	const money = useCaseMoneyMap();
	const create = useDialogParam("cases-create", {
		clear: ["client", "returnTo"],
	});
	const quickView = useDialogParam("cases-quick-view", { clear: ["case"] });
	const closeReopen = useCloseReopenCase();
	const [filter, setFilter] = useState<Filter>("all");
	const [query, setQuery] = useState("");
	const [sort, setSort] = useState<SortDescriptor>({
		column: "file",
		direction: "descending",
	});
	const today = localDate();

	const all: Row[] = useMemo(
		() =>
			cases.map((c) => ({
				id: c.id,
				kase: c,
				client: clientTableName(lookups.clientById(c.fkClientID)),
				court: lookups.courtName(c.fkCourtID),
				money: money.get(c.id),
			})),
		[cases, lookups, money],
	);

	const counts = useMemo(
		() => ({
			all: all.length,
			open: all.filter((r) => r.kase.Status === "Open").length,
			closed: all.filter((r) => r.kase.Status === "Closed").length,
		}),
		[all],
	);

	const q = query.trim();
	const rows = useMemo(() => {
		const filtered = all.filter(
			(r) =>
				(filter === "all" ||
					r.kase.Status === CaseStatusValues[filter === "open" ? 0 : 1]) &&
				(!q ||
					String(r.kase.FileNumber) === q ||
					String(r.kase.FileNumberClosed) === q),
		);
		const dir = sort.direction === "ascending" ? 1 : -1;
		return [...filtered].sort(
			(a, b) => dir * compare(a, b, String(sort.column)),
		);
	}, [all, filter, q, sort]);

	const columns: Column<Row>[] = [
		{
			id: "file",
			name: "File #",
			width: 104,
			isRowHeader: true,
			allowsSorting: true,
			render: (r) => (
				<Link data-testid="cases-link-file" href={caseHref(r.id)}>
					<Mono>{r.kase.FileNumber}</Mono>
				</Link>
			),
		},
		{
			id: "client",
			name: "Client",
			render: (r) => (
				<Link
					className="block truncate"
					data-testid="cases-link-client"
					href={`/clients/${r.kase.fkClientID}`}
				>
					{r.client}
				</Link>
			),
		},
		{
			id: "status",
			name: "Status",
			width: 104,
			render: (r) => (
				<Badge tone={r.kase.Status === "Open" ? "open" : "closed"}>
					{r.kase.Status}
				</Badge>
			),
		},
		{ id: "court", name: "Court", render: (r) => r.court },
		{
			id: "1st-appearance-date",
			name: "1st Appearance Date",
			width: 176,
			allowsSorting: true,
			render: (r) => (
				<DateCell
					overdue={
						r.kase.Status === "Open" &&
						Boolean(r.kase["1stApp"]) &&
						(r.kase["1stApp"] ?? "") < today
					}
					value={r.kase["1stApp"]}
				/>
			),
		},
		{
			id: "total-fee",
			name: "Total Fee",
			width: 120,
			align: "right",
			allowsSorting: true,
			render: (r) => <MoneyCell value={r.kase.FeeTotal} />,
		},
		{
			id: "balance-owing",
			name: "Balance Owing",
			width: 136,
			align: "right",
			allowsSorting: true,
			render: (r) => <MoneyCell owing value={r.money?.owing} />,
		},
		{
			id: "date-opened",
			name: "Date Opened",
			width: 128,
			allowsSorting: true,
			render: (r) => <DateCell value={r.kase.DateOpened} />,
		},
	];

	const more: PageHeaderMoreItem[] = [
		{
			id: "watch-list",
			label: "Watch List",
			href: watchListHref,
			"data-testid": "cases-btn-watch-list",
		},
		...(role === "ROLE-ADMIN"
			? [
					{
						id: "letter-templates",
						label: "Letter templates",
						href: letterTemplatesHref,
						"data-testid": "cases-btn-letter-templates",
					},
				]
			: []),
	];

	return (
		<PageBody data-testid="page-cases-list" fill>
			<PageHeader
				more={more}
				moreTestId="cases-header-btn-more"
				primary={
					<Button
						data-testid="cases-btn-create"
						onPress={create.open}
						variant="primary"
					>
						<Plus aria-hidden="true" className="-ml-1 size-4" strokeWidth={2} />
						Create Case
					</Button>
				}
				title="Cases"
			/>
			<DataTable
				aria-label="Cases"
				columns={columns}
				data-testid="tbl-cases"
				dependencies={[sort]}
				empty={
					all.length === 0 ? (
						<EmptyState
							action={
								<Button
									data-testid="cases-empty-btn-create"
									onPress={create.open}
									variant="secondary"
								>
									<Plus
										aria-hidden="true"
										className="-ml-1 size-4"
										strokeWidth={2}
									/>
									Create Case
								</Button>
							}
							data-testid="cases-empty"
							title="No cases yet."
						/>
					) : q ? (
						<EmptyState
							data-testid="cases-empty"
							title={`No case matches "${q}".`}
						/>
					) : (
						<EmptyState
							data-testid="cases-empty"
							title={`No ${filter} cases.`}
						/>
					)
				}
				fillHeight
				getRowId={(r) => r.id}
				onRowAction={(r) => router.push(caseHref(r.id))}
				onSortChange={setSort}
				rowActions={[
					{
						id: "open",
						label: "Open Case",
						onAction: (r) => router.push(caseHref(r.id)),
					},
					{
						id: "quick-view",
						label: "Quick View",
						onAction: (r) => quickView.openWith({ case: r.id }),
					},
					{
						id: "close-file",
						label: "Close File",
						isHidden: (r) => r.kase.Status !== "Open",
						onAction: (r) => closeReopen.request(r.kase),
					},
					{
						id: "reopen",
						label: "Reopen",
						isHidden: (r) => r.kase.Status !== "Closed",
						onAction: (r) => closeReopen.request(r.kase),
					},
				]}
				rowDataAttrs={(r) => ({
					"data-row": "case",
					"data-file-number": String(r.kase.FileNumber),
				})}
				rows={rows}
				search={{
					value: query,
					onChange: setQuery,
					searchLabel: "Search by File # or Closed File #",
					searchPlaceholder: "Search by File # or Closed File #",
				}}
				sortDescriptor={sort}
				toolbarStart={
					<StatusTabs
						aria-label="Status"
						data-testid="cases-status-tabs"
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
			<CasesCreateDialog />
			<CasesQuickViewDialog />
			{closeReopen.dialog}
		</PageBody>
	);
}
