"use client";

import { formatDateTime } from "@/shared/lib/format";
import { Button } from "./button";
import { type Column, DataTable } from "./data-table";
import { Dialog, DialogBody, DialogFooter } from "./dialog";
import { EmptyState } from "./empty-state";

/** One change (an AuditEntry). Build rows with `historyRows` of `@/entities/audit-entry` (newest first). */
export interface HistoryRow {
	id: string;
	/** "YYYY-MM-DDTHH:mm:ss" (shown as date and time). */
	date: string;
	/** Full name of the user. */
	user: string;
	action: string;
	field?: string;
	oldValue?: string;
	newValue?: string;
	reason?: string;
}

type OptionalKey = "field" | "oldValue" | "newValue" | "reason";

const COLUMNS: (Column<HistoryRow> & { key?: OptionalKey })[] = [
	{
		id: "date",
		name: "Date",
		width: 184,
		isRowHeader: true,
		render: (r) => formatDateTime(r.date),
	},
	{ id: "user", name: "User", width: 144, render: (r) => r.user },
	{ id: "action", name: "Action", width: 112, render: (r) => r.action },
	{
		id: "field",
		key: "field",
		name: "Field",
		width: 144,
		wrap: true,
		render: (r) => r.field ?? "",
	},
	{
		id: "old-value",
		key: "oldValue",
		name: "Old Value",
		wrap: true,
		render: (r) => r.oldValue ?? "",
	},
	{
		id: "new-value",
		key: "newValue",
		name: "New Value",
		wrap: true,
		render: (r) => r.newValue ?? "",
	},
	{
		id: "reason",
		key: "reason",
		name: "Reason",
		wrap: true,
		render: (r) => r.reason ?? "",
	},
];

export interface HistoryTableProps {
	/** `tbl-<slug>`; headers `th-<slug>-date|user|action|field|old-value|new-value|reason`. */
	"data-testid": string;
	/** Accessible name of the table (default "History"). */
	"aria-label"?: string;
	rows: HistoryRow[];
}

/** Change history of one or more records: fixed columns Date, User, Action, Field, Old Value, New Value, Reason.
 *  A column empty on every row is hidden. Empty: "No changes recorded." Rows `data-row="audit" data-audit-id`. */
export function HistoryTable({ rows, ...rest }: HistoryTableProps) {
	const columns = COLUMNS.filter(
		(c) => !c.key || rows.some((r) => r[c.key as OptionalKey]),
	);
	return (
		<DataTable
			aria-label={rest["aria-label"] ?? "History"}
			columns={columns}
			data-testid={rest["data-testid"]}
			empty={<EmptyState title="No changes recorded." />}
			getRowId={(r) => r.id}
			rowDataAttrs={(r) => ({ "data-row": "audit", "data-audit-id": r.id })}
			rows={rows}
		/>
	);
}

export interface HistoryDialogProps {
	/** `dlg-<slug>`, body `page-<slug>`, table `tbl-<slug>`, button `<slug>-btn-close`. */
	slug: string;
	/** Dialog title, also the table's accessible name (e.g. "Invoice History"). */
	title: string;
	isOpen: boolean;
	onOpenChange: (open: boolean) => void;
	rows: HistoryRow[];
}

/** Read-only dialog of a HistoryTable, for every "History" button and menu item. Opened by state. */
export function HistoryDialog({
	slug,
	title,
	isOpen,
	onOpenChange,
	rows,
}: HistoryDialogProps) {
	return (
		<Dialog
			data-testid={`dlg-${slug}`}
			isOpen={isOpen}
			onOpenChange={onOpenChange}
			size="xl"
			slug={slug}
			title={title}
		>
			<DialogBody slug={slug}>
				<HistoryTable
					aria-label={title}
					data-testid={`tbl-${slug}`}
					rows={rows}
				/>
			</DialogBody>
			<DialogFooter>
				<Button
					data-testid={`${slug}-btn-close`}
					onPress={() => onOpenChange(false)}
					variant="secondary"
				>
					Close
				</Button>
			</DialogFooter>
		</Dialog>
	);
}
