"use client";

import { Plus } from "lucide-react";
import { type ReactNode, useMemo, useState } from "react";
import { useSession } from "@/shared/lib/session";
import { useDialogParam } from "@/shared/lib/use-dialog-param";
import {
	Button,
	type Column,
	DataTable,
	EmptyState,
	PageBody,
	PageHeader,
	type PageHeaderMoreItem,
	type RowAction,
	StatusTabs,
} from "@/shared/ui";
import { HistoryUrlDialog } from "./history-url-dialog";

export interface ConfigRow {
	id: string;
	active: boolean;
	deleted: boolean;
}

type Filter = "all" | "active" | "inactive" | "deleted";

export interface ConfigListProps<R extends ConfigRow> {
	/** `page-<slug>`, `tbl-<slug>`, `<slug>-btn-*`, `<slug>-tabs`, `input-<slug>-search`. */
	slug: string;
	title: string;
	/** Name of the current section as a breadcrumb (default `title`). */
	crumb?: string;
	/** "New Office"; leave out when the list has no create button (number sequences). */
	newLabel?: string;
	/** Plural in lower case, for the empty sentences ("offices"). */
	noun: string;
	onNew?: () => void;
	onOpen: (row: R) => void;
	columns: Column<R>[];
	rows: R[];
	/** Text a search matches; leave out for a list without search. */
	searchText?: (row: R) => string;
	searchPlaceholder?: string;
	/** Fixed order of the rows. */
	compare?: (a: R, b: R) => number;
	/** Status tabs (default true; number sequences have none). */
	tabs?: boolean;
	/** Deactivate / Activate item of the row menu. */
	toggle?: {
		labels?: [off: string, on: string];
		hidden?: (row: R) => boolean;
		/** Why the item is dimmed. */
		block: (row: R) => string | undefined;
		onToggle: (row: R) => void;
	};
	/** Items between the toggle and History. */
	extraActions?: RowAction<R>[];
	/** AuditEntry.EntityName for the History item (undefined: no History). */
	historyEntity?: string | ((row: R) => string);
	/** In the header, under the title (the catalog picker). */
	headerChildren?: ReactNode;
	/** Under the header, above the table (the catalog picker). The section menu (SetupNav) is the vertical menu of
	 *  the Firm Setup layout (app/firm-setup/layout.tsx), not part of the page. */
	belowNav?: ReactNode;
	/** More header items (⋯). */
	more?: PageHeaderMoreItem[];
	/** Page fills the height and the table scrolls inside (default true). */
	fill?: boolean;
	/** Under the table (a second table). */
	below?: ReactNode;
	/** Dialogs (they take no room on the page). */
	children?: ReactNode;
	/** Shown when the list is empty instead of the default sentence. */
	emptyTitle?: string;
	"aria-label"?: string;
}

/** The list page of Firm Setup (DESIGN §5 list pattern): header with one primary, status tabs with counts and
 *  search on one row, whole-row click opens the edit dialog, ⋯ with Edit, Deactivate / Activate, extras, History.
 *  "Deleted" is a tab and History is a menu item for ROLE-ADMIN only (rbac). */
export function ConfigList<R extends ConfigRow>({
	slug,
	title,
	crumb,
	newLabel,
	noun,
	onNew,
	onOpen,
	columns,
	rows,
	searchText,
	searchPlaceholder,
	compare,
	tabs = true,
	toggle,
	extraActions = [],
	historyEntity,
	headerChildren,
	belowNav,
	more,
	fill = true,
	below,
	children,
	emptyTitle,
	...rest
}: ConfigListProps<R>) {
	const isAdmin = useSession()?.role === "ROLE-ADMIN";
	const history = useDialogParam("firm-setup-history", {
		clear: ["entity", "record"],
	});
	const [filter, setFilter] = useState<Filter>("all");
	const [query, setQuery] = useState("");

	const live = rows.filter((r) => !r.deleted);
	const counts = {
		all: live.length,
		active: live.filter((r) => r.active).length,
		inactive: live.filter((r) => !r.active).length,
		deleted: rows.length - live.length,
	};
	const q = query.trim().toLowerCase();
	const shown = useMemo(() => {
		const list = rows.filter(
			(r) =>
				(filter === "deleted"
					? r.deleted
					: !r.deleted &&
						(filter === "all" || (filter === "active") === r.active)) &&
				(!q || !searchText || searchText(r).toLowerCase().includes(q)),
		);
		return compare ? [...list].sort(compare) : list;
	}, [rows, filter, q, searchText, compare]);

	const newButton = (variant: "primary" | "secondary") =>
		newLabel ? (
			<Button data-testid={`${slug}-btn-new`} onPress={onNew} variant={variant}>
				<Plus aria-hidden="true" className="-ml-1 size-4" strokeWidth={2} />
				{newLabel}
			</Button>
		) : null;

	const actions: RowAction<R>[] = [
		{
			id: "edit",
			label: "Edit",
			"data-testid": `${slug}-btn-edit`,
			isHidden: (r) => r.deleted,
			onAction: onOpen,
		},
	];
	if (toggle) {
		const [off, on] = toggle.labels ?? ["Deactivate", "Activate"];
		actions.push({
			id: "toggle",
			label: (r) => (r.active ? off : on),
			"data-testid": `${slug}-btn-toggle`,
			isHidden: (r) => r.deleted || Boolean(toggle.hidden?.(r)),
			isDisabled: (r) => Boolean(toggle.block(r)),
			disabledReason: (r) => toggle.block(r) ?? "",
			onAction: toggle.onToggle,
		});
	}
	for (const a of extraActions)
		actions.push({
			...a,
			isHidden: (r) => r.deleted || Boolean(a.isHidden?.(r)),
		});
	if (historyEntity)
		actions.push({
			id: "history",
			label: "History",
			"data-testid": `${slug}-btn-history`,
			isHidden: () => !isAdmin,
			onAction: (r) =>
				history.openWith({
					entity:
						typeof historyEntity === "function"
							? historyEntity(r)
							: historyEntity,
					record: r.id,
				}),
		});

	const tabItems = [
		{ id: "all", label: "All", count: counts.all },
		{ id: "active", label: "Active", count: counts.active },
		{ id: "inactive", label: "Inactive", count: counts.inactive },
		...(isAdmin
			? [{ id: "deleted", label: "Deleted", count: counts.deleted }]
			: []),
	];

	return (
		<PageBody data-testid={`page-${slug}`} fill={fill}>
			<PageHeader
				breadcrumbs={[
					{ label: "Firm Setup", href: "/firm-setup" },
					{ label: crumb ?? title },
				]}
				className="pt-0"
				more={more}
				moreTestId={`${slug}-btn-more`}
				primary={newButton("primary")}
				title={title}
			>
				{headerChildren}
			</PageHeader>
			{belowNav ? <div className="mb-4 shrink-0">{belowNav}</div> : null}
			<DataTable
				aria-label={rest["aria-label"] ?? title}
				columns={columns}
				data-testid={`tbl-${slug}`}
				empty={
					<EmptyState
						action={rows.length === 0 ? newButton("secondary") : undefined}
						data-testid={`${slug}-empty`}
						title={
							q
								? `No ${noun} match "${query.trim()}".`
								: rows.length === 0
									? (emptyTitle ?? `No ${noun} yet.`)
									: `No ${filter === "all" ? "" : `${filter} `}${noun}.`
						}
					/>
				}
				fillHeight={fill}
				getRowId={(r) => r.id}
				onRowAction={(r) => {
					if (!r.deleted) onOpen(r);
				}}
				rowActions={actions}
				rowDataAttrs={(r) => ({ "data-row": slug, "data-id": r.id })}
				rows={shown}
				search={
					searchText
						? {
								value: query,
								onChange: setQuery,
								searchLabel: "Search",
								searchPlaceholder,
							}
						: undefined
				}
				toolbarStart={
					tabs ? (
						<StatusTabs
							aria-label="Status"
							data-testid={`${slug}-tabs`}
							items={tabItems}
							onSelectionChange={(id) => setFilter(id as Filter)}
							selectedKey={filter}
						/>
					) : undefined
				}
			/>
			{below}
			{children}
			<HistoryUrlDialog />
		</PageBody>
	);
}
