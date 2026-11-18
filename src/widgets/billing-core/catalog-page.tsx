"use client";

import { Plus } from "lucide-react";
import { type ReactNode, useMemo, useState } from "react";
import {
	Badge,
	Button,
	type Column,
	DataTable,
	EmptyState,
	Link,
	PageBody,
	PageHeader,
	type SortDescriptor,
	StatusTabs,
} from "@/shared/ui";

/** One row of a billing catalog (Billable Items, Cost Types): the list pattern with Active / Inactive tabs. */
export interface CatalogRow {
	id: string;
	description: string;
	active: boolean;
	/** In use (BR-BIL-20): the row can be deactivated but not deleted. */
	used: boolean;
}

type Filter = "all" | "active" | "inactive";

export interface CatalogPageProps<R extends CatalogRow> {
	/** `page-<slug>`, `tbl-<slug>`, `<slug>-btn-*`, `<slug>-tabs`. */
	slug: string;
	/** Page title and last breadcrumb ("Billable Items"). */
	title: string;
	newLabel: string;
	/** Empty list sentence ("No billable items yet."). */
	emptyTitle: string;
	/** "item" gives `No item matches "x".` */
	noun: string;
	rows: R[];
	/** The column between Description and Status. */
	middleColumn: Column<R>;
	disabledDeleteReason: string;
	onOpen: (id?: string) => void;
	onToggle: (row: R) => void;
	onDelete: (row: R) => void;
	/** A compact strip under the title (above the table). */
	headerExtra?: ReactNode;
	/** Dialogs (portals); they take no room on the page. */
	children?: ReactNode;
}

/** Page of a small billing catalog. Both roles may use it (BR-BIL-20). */
export function CatalogPage<R extends CatalogRow>({
	slug,
	title,
	newLabel,
	emptyTitle,
	noun,
	rows,
	middleColumn,
	disabledDeleteReason,
	onOpen,
	onToggle,
	onDelete,
	headerExtra,
	children,
}: CatalogPageProps<R>) {
	const [filter, setFilter] = useState<Filter>("all");
	const [query, setQuery] = useState("");
	const [sort, setSort] = useState<SortDescriptor>({
		column: "description",
		direction: "ascending",
	});

	const counts = useMemo(
		() => ({
			all: rows.length,
			active: rows.filter((r) => r.active).length,
			inactive: rows.filter((r) => !r.active).length,
		}),
		[rows],
	);
	const q = query.trim().toLowerCase();
	const shown = useMemo(() => {
		const dir = sort.direction === "ascending" ? 1 : -1;
		return rows
			.filter(
				(r) =>
					(filter === "all" || (filter === "active") === r.active) &&
					(!q || r.description.toLowerCase().includes(q)),
			)
			.sort((a, b) => dir * a.description.localeCompare(b.description));
	}, [rows, filter, q, sort]);

	const columns: Column<R>[] = [
		{
			id: "description",
			name: "Description",
			isRowHeader: true,
			allowsSorting: true,
			render: (r) => (
				<Link
					data-testid={`${slug}-link-description`}
					onPress={() => onOpen(r.id)}
				>
					{r.description}
				</Link>
			),
		},
		middleColumn,
		{
			id: "status",
			name: "Status",
			width: 104,
			render: (r) => (
				<Badge tone={r.active ? "open" : "closed"}>
					{r.active ? "Active" : "Inactive"}
				</Badge>
			),
		},
	];

	const newButton = (variant: "primary" | "secondary") => (
		<Button
			data-testid={`${slug}-btn-new`}
			onPress={() => onOpen()}
			variant={variant}
		>
			<Plus aria-hidden="true" className="-ml-1 size-4" strokeWidth={2} />
			{newLabel}
		</Button>
	);

	return (
		<PageBody data-testid={`page-${slug}`} fill>
			<PageHeader
				breadcrumbs={[{ label: "Billing", href: "/billing" }, { label: title }]}
				className="pt-0"
				primary={newButton("primary")}
				title={title}
			>
				{headerExtra}
			</PageHeader>
			<DataTable
				aria-label={title}
				columns={columns}
				data-testid={`tbl-${slug}`}
				dependencies={[sort]}
				empty={
					<EmptyState
						action={rows.length === 0 ? newButton("secondary") : undefined}
						data-testid={`${slug}-empty`}
						title={
							query.trim()
								? `No ${noun} matches "${query.trim()}".`
								: rows.length === 0
									? emptyTitle
									: `No ${filter} ${noun}s.`
						}
					/>
				}
				fillHeight
				getRowId={(r) => r.id}
				onRowAction={(r) => onOpen(r.id)}
				onSortChange={setSort}
				rowActions={[
					{
						id: "edit",
						label: "Edit",
						onAction: (r) => onOpen(r.id),
					},
					{
						id: "toggle",
						label: (r) => (r.active ? "Deactivate" : "Activate"),
						onAction: onToggle,
					},
					{
						id: "delete",
						label: "Delete",
						danger: true,
						isDisabled: (r) => r.used,
						disabledReason: () => disabledDeleteReason,
						onAction: onDelete,
					},
				]}
				rowDataAttrs={(r) => ({ "data-row": slug, "data-id": r.id })}
				rows={shown}
				search={{
					value: query,
					onChange: setQuery,
					searchLabel: "Search",
					searchPlaceholder: "Description",
				}}
				sortDescriptor={sort}
				toolbarStart={
					<StatusTabs
						aria-label="Status"
						data-testid={`${slug}-tabs`}
						items={[
							{ id: "all", label: "All", count: counts.all },
							{ id: "active", label: "Active", count: counts.active },
							{ id: "inactive", label: "Inactive", count: counts.inactive },
						]}
						onSelectionChange={(id) => setFilter(id as Filter)}
						selectedKey={filter}
					/>
				}
			/>
			{children}
		</PageBody>
	);
}
