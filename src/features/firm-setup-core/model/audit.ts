import { type AuditValue, logAudit } from "@/entities/audit-entry";

/** A changed field: label shown in the history, old value, new value. */
export type FieldChange = readonly [label: string, from: unknown, to: unknown];

const asAudit = (v: unknown): AuditValue =>
	v === undefined || v === null || v === ""
		? undefined
		: typeof v === "boolean" || typeof v === "number"
			? v
			: String(v);

/** BR-FIRM-23: one AuditEntry per changed field. The "Active" field reads as Deactivated / Reactivated. */
export function auditChanges(
	entity: string,
	recordId: string,
	userId: string,
	changes: readonly FieldChange[],
	activeLabels: readonly string[] = ["Active"],
) {
	for (const [label, from, to] of changes) {
		if (asAudit(from) === asAudit(to)) continue;
		const isActive = activeLabels.includes(label);
		logAudit({
			entity,
			recordId,
			action: isActive ? (to ? "Reactivated" : "Deactivated") : "Updated",
			field: label,
			oldValue: asAudit(from),
			newValue: asAudit(to),
			userId,
		});
	}
}

export function auditCreated(entity: string, recordId: string, userId: string) {
	logAudit({ entity, recordId, action: "Created", userId });
}

export function auditSoftDeleted(
	entity: string,
	recordId: string,
	userId: string,
	reason?: string,
) {
	logAudit({ entity, recordId, action: "Soft-deleted", reason, userId });
}

export function auditToggled(
	entity: string,
	recordId: string,
	userId: string,
	nowActive: boolean,
) {
	logAudit({
		entity,
		recordId,
		action: nowActive ? "Reactivated" : "Deactivated",
		field: "Active",
		oldValue: !nowActive,
		newValue: nowActive,
		userId,
	});
}
