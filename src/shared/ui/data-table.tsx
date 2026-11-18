"use client";

import {
	ArrowDown,
	ArrowUp,
	ChevronLeft,
	ChevronRight,
	ChevronsLeft,
	ChevronsRight,
	Ellipsis,
} from "lucide-react";
import {
	type CSSProperties,
	isValidElement,
	type ReactNode,
	useState,
} from "react";
import {
	Cell,
	Checkbox as RACCheckbox,
	Column as RACColumn,
	Row,
	type Selection,
	type SortDescriptor,
	Table,
	TableBody,
	TableHeader,
} from "react-aria-components";
import { cn } from "@/shared/lib/cn";
import { useCard } from "./card";
import { CheckboxBox } from "./checkbox";
import { EmptyState } from "./empty-state";
import { IconButton } from "./icon-button";
import { Menu, MenuItem, MenuTrigger } from "./menu";
import { SearchField } from "./search-field";
import { Skeleton } from "./utility";

export interface Column<T> {
	id: string;
	/** Header text (`th-<slug>-<id>`). */
	name: string;
	/** px (number) or any CSS length. Columns without a width share the rest. Give JSX columns a width. */
	width?: number | string;
	align?: "left" | "right";
	isRowHeader?: boolean;
	allowsSorting?: boolean;
	/** Let long text wrap (the row grows past 40px) instead of cutting it with "…". */
	wrap?: boolean;
	/** Let a long header wrap to two lines instead of cutting it with "…" (many narrow money columns). */
	headerWrap?: boolean;
	render: (row: T) => ReactNode;
}

interface RowActionBase<T> {
	id: string;
	label: string | ((row: T) => string);
	onAction: (row: T) => void;
	/** No permission for the role (rbac X): the item is not shown. */
	isHidden?: (row: T) => boolean;
	danger?: boolean;
	/** Default `<slug>-btn-<id>`. */
	"data-testid"?: string;
}

/** A row menu item. `isDisabled` and `disabledReason` come together (a dimmed item always says why). */
export type RowAction<T> = RowActionBase<T> &
	(
		| { isDisabled?: undefined; disabledReason?: undefined }
		| {
				/** Not possible in the row's state: the item shows dimmed with `disabledReason` under its label. */
				isDisabled: (row: T) => boolean;
				/** Why the item is dimmed; linked with aria-describedby. */
				disabledReason: (row: T) => string;
		  }
	);

export interface DataTableProps<T> {
	/** `tbl-<slug>` on the outer block, always present (plus `tbl-<slug>-empty|loading|error`). */
	"data-testid": string;
	"aria-label": string;
	columns: Column<T>[];
	rows: T[];
	getRowId: (row: T) => string;
	/** `data-row` plus `data-<key>` on each row. */
	rowDataAttrs?: (row: T) => Record<string, string>;
	/** Whole-row click (opens the record). */
	onRowAction?: (row: T) => void;
	/** Row menu ⋯ in its own column. */
	rowActions?: RowAction<T>[];
	/** Search on the right of the toolbar; input `input-<slug>-search`, clear button named "Clear". */
	search?: {
		value: string;
		onChange: (v: string) => void;
		searchLabel: string;
		searchPlaceholder?: string;
	};
	/** Left of the toolbar (StatusTabs). */
	toolbarStart?: ReactNode;
	/** Rows per page, default 25. Pagination (`data-part="pagination"`) shows when there is more than one page. */
	pageSize?: number;
	sortDescriptor?: SortDescriptor;
	onSortChange?: (d: SortDescriptor) => void;
	selectionMode?: "none" | "multiple";
	selectedKeys?: Selection;
	onSelectionChange?: (keys: Selection) => void;
	/** State read by cells outside `rows`. */
	dependencies?: unknown[];
	isLoading?: boolean;
	error?: string;
	/** Empty state (an EmptyState). */
	empty?: ReactNode;
	/** List pages: fill the remaining height and scroll inside with a sticky header. */
	fillHeight?: boolean;
}

function widthStyle(
	width: number | string | undefined,
): CSSProperties | undefined {
	if (width === undefined) return undefined;
	return { width: typeof width === "number" ? `${width}px` : width };
}

function cellContent(value: ReactNode, wrap?: boolean): ReactNode {
	if (!wrap && (typeof value === "string" || typeof value === "number")) {
		return (
			<span className="block truncate" title={String(value)}>
				{value}
			</span>
		);
	}
	if (value === null || value === undefined || value === false) return null;
	return isValidElement(value) || Array.isArray(value) ? value : String(value);
}

function slugOf(testId: string): string {
	return testId.startsWith("tbl-") ? testId.slice(4) : testId;
}

/** Table of the app (React Aria Table): `table-fixed`, no horizontal scroll, 40px rows with one hairline each,
 *  hover and pointer on the whole row, money right-aligned and tabular, row menu ⋯, search, pagination. */
export function DataTable<T>({
	columns,
	rows,
	getRowId,
	rowDataAttrs,
	onRowAction,
	rowActions,
	search,
	toolbarStart,
	pageSize = 25,
	sortDescriptor,
	onSortChange,
	selectionMode = "none",
	selectedKeys,
	onSelectionChange,
	dependencies = [],
	isLoading,
	error,
	empty,
	fillHeight,
	...rest
}: DataTableProps<T>) {
	const testId = rest["data-testid"];
	const slug = slugOf(testId);
	const [page, setPage] = useState(1);
	// Back to page 1 when the set of rows changes (filter, tab) or the search text changes; sorting keeps the
	// same set of rows, so it keeps the page. Adjusted during render (no effect, no flash of the old page).
	const rowSetKey = `${search?.value ?? ""}\u0000${rows.map(getRowId).sort().join("\u0001")}`;
	const [lastRowSetKey, setLastRowSetKey] = useState(rowSetKey);
	if (rowSetKey !== lastRowSetKey) {
		setLastRowSetKey(rowSetKey);
		setPage(1);
	}

	const card = useCard();
	const pageCount = Math.max(1, Math.ceil(rows.length / pageSize));
	const current = Math.min(page, pageCount);
	const pageRows = rows.slice((current - 1) * pageSize, current * pageSize);
	const state = error
		? "error"
		: isLoading
			? "loading"
			: rows.length === 0
				? "empty"
				: "rows";
	const hasActions = Boolean(rowActions?.length);
	const selectable = selectionMode === "multiple";
	const byId = new Map(pageRows.map((r) => [getRowId(r), r] as const));

	// Inside a flush Card (e.g. Tabs variant="card"): inset 24px instead of bleeding 12px past the text,
	// and drop the last row's line so it does not double the card border.
	const flush = Boolean(card?.flush);
	const bleed = flush ? "px-6" : "-mx-3 px-3";
	const edge = flush ? "first:pl-6 last:pr-6" : null;
	const cellBase = cn(
		"h-row border-line text-fg border-b px-3 align-middle",
		edge,
		flush && "group-last/row:border-b-0",
	);

	return (
		<div
			className={cn("flex flex-col", fillHeight && "min-h-0 flex-1")}
			data-state={state}
			data-testid={testId}
		>
			{toolbarStart || search ? (
				<div
					className={cn(
						"border-line flex shrink-0 items-end justify-between gap-6 border-b",
						bleed,
					)}
				>
					<div className="min-w-0">{toolbarStart}</div>
					{search ? (
						<SearchField
							className="mb-2 w-80"
							data-testid={`input-${slug}-search`}
							label={search.searchLabel}
							onChange={search.onChange}
							placeholder={search.searchPlaceholder}
							value={search.value}
						/>
					) : null}
				</div>
			) : null}
			<div
				className={cn(
					"overflow-x-hidden",
					!flush && "-mx-3",
					fillHeight && "min-h-0 flex-1 overflow-y-auto",
				)}
			>
				<Table
					aria-label={rest["aria-label"]}
					className="text-body w-full table-fixed border-separate border-spacing-0"
					data-testid={`${testId}-grid`}
					onRowAction={
						onRowAction
							? (key) => {
									const row = byId.get(String(key));
									if (row) onRowAction(row);
								}
							: undefined
					}
					onSelectionChange={onSelectionChange}
					onSortChange={onSortChange}
					selectedKeys={selectedKeys}
					selectionBehavior="toggle"
					selectionMode={selectable ? "multiple" : "none"}
					sortDescriptor={sortDescriptor}
				>
					<TableHeader className={cn(fillHeight && "sticky top-0 z-10")}>
						{selectable ? (
							<RACColumn
								className={cn(
									"border-line bg-paper h-10 w-12 border-b px-3 text-left",
									edge,
								)}
								id="__select"
							>
								<RACCheckbox
									aria-label="Select all"
									className="group flex items-center outline-none"
									data-testid={`${slug}-select-all`}
									slot="selection"
								>
									<CheckboxBox />
								</RACCheckbox>
							</RACColumn>
						) : null}
						{columns.map((c) => (
							<RACColumn
								allowsSorting={c.allowsSorting}
								className={cn(
									"group border-line bg-paper text-caption text-fg-muted border-b px-3 font-medium outline-none",
									c.headerWrap
										? "h-10 py-1.5 leading-tight"
										: "h-10 whitespace-nowrap",
									edge,
									c.align === "right" ? "text-right" : "text-left",
									c.allowsSorting && "data-[hovered]:text-fg cursor-default",
									"data-[focus-visible]:outline-accent data-[focus-visible]:outline-2 data-[focus-visible]:-outline-offset-2",
								)}
								data-testid={`th-${slug}-${c.id}`}
								id={c.id}
								isRowHeader={c.isRowHeader}
								key={c.id}
								style={widthStyle(c.width)}
							>
								{({ sortDirection }) => (
									<span
										className={cn(
											"inline-flex max-w-full items-center gap-1",
											c.align === "right" && "flex-row-reverse",
										)}
									>
										<span
											className={c.headerWrap ? "line-clamp-2" : "truncate"}
										>
											{c.name}
										</span>
										{sortDirection === "ascending" ? (
											<ArrowUp
												aria-hidden="true"
												className="text-fg size-3.5 shrink-0"
												strokeWidth={2}
											/>
										) : sortDirection === "descending" ? (
											<ArrowDown
												aria-hidden="true"
												className="text-fg size-3.5 shrink-0"
												strokeWidth={2}
											/>
										) : null}
									</span>
								)}
							</RACColumn>
						))}
						{hasActions ? (
							<RACColumn
								className={cn(
									"border-line bg-paper h-10 w-14 border-b px-3",
									edge,
								)}
								id="__actions"
							>
								<span className="sr-only">Actions</span>
							</RACColumn>
						) : null}
					</TableHeader>
					<TableBody
						dependencies={[columns, current, rowActions, ...dependencies]}
						items={state === "rows" ? pageRows : []}
						renderEmptyState={() =>
							state === "error" ? (
								<div
									className="text-body text-danger py-12 text-center"
									data-testid={`${testId}-error`}
									role="alert"
								>
									{error}
								</div>
							) : state === "loading" ? (
								<div
									aria-busy="true"
									aria-label="Loading"
									data-testid={`${testId}-loading`}
									role="status"
								>
									{[0, 1, 2, 3, 4].map((i) => (
										<div
											className={cn(
												"h-row border-line flex items-center gap-6 border-b",
												flush ? "px-6 last:border-b-0" : "px-3",
											)}
											key={i}
										>
											<Skeleton className="w-16" />
											<Skeleton className="w-40" />
											<Skeleton className="w-24" />
											<Skeleton className="ml-auto w-20" />
										</div>
									))}
								</div>
							) : (
								<div data-testid={`${testId}-empty`}>
									{empty ?? <EmptyState title="Nothing to show yet." />}
								</div>
							)
						}
					>
						{(row: T) => {
							const id = getRowId(row);
							const actions = (rowActions ?? []).filter(
								(a) => !a.isHidden?.(row),
							);
							return (
								<Row
									className={cn(
										"group/row outline-none",
										onRowAction && "data-[hovered]:bg-hover cursor-pointer",
										"data-[selected]:bg-hover",
										"data-[focus-visible]:outline-accent data-[focus-visible]:outline-2 data-[focus-visible]:-outline-offset-2",
									)}
									id={id}
									{...(rowDataAttrs ? rowDataAttrs(row) : {})}
								>
									{selectable ? (
										<Cell className={cn(cellBase, "w-12")}>
											<RACCheckbox
												aria-label="Select row"
												className="group flex items-center outline-none"
												data-testid={`${slug}-select-row`}
												slot="selection"
											>
												<CheckboxBox />
											</RACCheckbox>
										</Cell>
									) : null}
									{columns.map((c) => (
										<Cell
											className={cn(
												cellBase,
												c.wrap
													? "py-2.5 whitespace-normal"
													: "overflow-hidden whitespace-nowrap",
												c.align === "right" && "text-right tabular-nums",
											)}
											key={c.id}
										>
											{cellContent(c.render(row), c.wrap)}
										</Cell>
									))}
									{hasActions ? (
										<Cell className={cn(cellBase, "py-0 text-right")}>
											{actions.length ? (
												<MenuTrigger>
													<IconButton
														data-testid={`${slug}-btn-more`}
														hideTooltip
														icon={<Ellipsis />}
														label="Row actions"
														size="sm"
													/>
													<Menu
														aria-label="Row actions"
														data-testid={`${slug}-btn-more-list`}
														onAction={(key) =>
															actions.find((a) => a.id === key)?.onAction(row)
														}
													>
														{actions.map((a) => (
															<MenuItem
																danger={a.danger}
																data-testid={
																	a["data-testid"] ?? `${slug}-btn-${a.id}`
																}
																disabledReason={a.disabledReason?.(row)}
																id={a.id}
																isDisabled={a.isDisabled?.(row) ?? false}
																key={a.id}
															>
																{typeof a.label === "function"
																	? a.label(row)
																	: a.label}
															</MenuItem>
														))}
													</Menu>
												</MenuTrigger>
											) : null}
										</Cell>
									) : null}
								</Row>
							);
						}}
					</TableBody>
				</Table>
			</div>
			{state === "rows" && pageCount > 1 ? (
				<div
					className={cn(
						"text-body text-fg-muted flex h-12 shrink-0 items-center justify-between",
						bleed,
						flush && "border-line border-t",
					)}
					data-part="pagination"
				>
					<span className="tabular-nums">
						{(current - 1) * pageSize + 1}-
						{Math.min(current * pageSize, rows.length)} of {rows.length}
					</span>
					<div className="flex items-center gap-1">
						<IconButton
							data-testid={`${slug}-btn-first`}
							hideTooltip
							icon={<ChevronsLeft />}
							isDisabled={current === 1}
							label="First page"
							onPress={() => setPage(1)}
							size="sm"
						/>
						<IconButton
							data-testid={`${slug}-btn-prev`}
							hideTooltip
							icon={<ChevronLeft />}
							isDisabled={current === 1}
							label="Previous page"
							onPress={() => setPage(current - 1)}
							size="sm"
						/>
						<span className="text-body px-2 tabular-nums">
							Page {current} of {pageCount}
						</span>
						<IconButton
							data-testid={`${slug}-btn-next`}
							hideTooltip
							icon={<ChevronRight />}
							isDisabled={current === pageCount}
							label="Next page"
							onPress={() => setPage(current + 1)}
							size="sm"
						/>
						<IconButton
							data-testid={`${slug}-btn-last`}
							hideTooltip
							icon={<ChevronsRight />}
							isDisabled={current === pageCount}
							label="Last page"
							onPress={() => setPage(pageCount)}
							size="sm"
						/>
					</div>
				</div>
			) : null}
		</div>
	);
}
