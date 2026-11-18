import type { HistoryRow } from "@/shared/ui";
import type { AuditEntry } from "../model/types";
import { createAuditEntry } from "./useAuditEntry";

/** A value as stored in AuditEntry.OldValue / NewValue: numbers as digits, booleans "Yes" / "No". */
export type AuditValue = string | number | boolean | null | undefined;

export interface LogAuditInput {
	/** AuditEntry.EntityName: the entity name of data.md ("Case", "Ticket", "Invoice", "TicketBillable"…). */
	entity: string;
	/** AuditEntry.RecordID: id of the record. */
	recordId: string;
	/** AuditEntry.Action: "Created", "Updated", "Soft-deleted", "Restored", "Voided", "Deactivated", "Completed"… */
	action: string;
	/** AuditEntry.FieldName: data.md field name of a single-field change. */
	field?: string;
	oldValue?: AuditValue;
	newValue?: AuditValue;
	/** Reason typed in a ReasonDialog (soft delete, void, NSF…). */
	reason?: string;
	/** Who did it: `useSession()?.id`. */
	userId: string;
	/** Default: now. */
	at?: Date;
}

function text(v: AuditValue): string | undefined {
	if (v === null || v === undefined || v === "") return undefined;
	if (typeof v === "boolean") return v ? "Yes" : "No";
	return String(v);
}

const pad = (n: number) => String(n).padStart(2, "0");

/** Write one AuditEntry (BR-FIRM-23) through the store. The one way every module records a change (DESIGN.md §5):
 *  call it right after the create/update it describes, once per changed field for edits. */
export function logAudit(input: LogAuditInput): AuditEntry {
	const d = input.at ?? new Date();
	return createAuditEntry({
		fkUserID: input.userId,
		DateTimeStamp: `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`,
		EntityName: input.entity,
		RecordID: input.recordId,
		Action: input.action,
		FieldName: input.field,
		OldValue: text(input.oldValue),
		NewValue: text(input.newValue),
		Reason: input.reason?.trim() || undefined,
	});
}

/** Rows for HistoryTable / HistoryDialog: the AuditEntry of `entity` and `recordIds`, newest first.
 *  `userName` maps fkUserID to the full name (from `useUsers()`; entity slices do not import each other). */
export function historyRows(
	entries: readonly AuditEntry[],
	query: {
		entity: string;
		recordIds: readonly string[];
		userName: (userId: string) => string;
	},
): HistoryRow[] {
	const ids = new Set(query.recordIds);
	return entries
		.filter((e) => e.EntityName === query.entity && ids.has(e.RecordID))
		.sort(
			(a, b) =>
				b.DateTimeStamp.localeCompare(a.DateTimeStamp) ||
				b.id.localeCompare(a.id),
		)
		.map((e) => ({
			id: e.id,
			date: e.DateTimeStamp,
			user: query.userName(e.fkUserID),
			action: e.Action,
			field: e.FieldName,
			oldValue: e.OldValue,
			newValue: e.NewValue,
			reason: e.Reason,
		}));
}
