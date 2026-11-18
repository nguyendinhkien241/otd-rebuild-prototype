"use client";

import { useSearchParams } from "next/navigation";
import { historyRows, useAuditEntries } from "@/entities/audit-entry";
import { allOffices } from "@/entities/office";
import { allUsers, useUsers } from "@/entities/user";
import { useSession } from "@/shared/lib/session";
import { useDialogParam } from "@/shared/lib/use-dialog-param";
import { HistoryDialog } from "@/shared/ui";

const SLUG = "firm-setup-history";

/** Name of the record the history belongs to, for the dialog title ("History: Paolo Ricci"). */
function recordName(entity: string, record: string): string {
	if (entity === "User")
		return allUsers().find((u) => u.id === record)?.FullName ?? record;
	if (entity === "Office")
		return allOffices().find((o) => o.id === record)?.OfficeName ?? record;
	if (entity === "ProgramSettings") return "Settings";
	return record;
}

/** `?dialog=firm-setup-history&entity=<Name>&record=<id>`: change history of one configuration row.
 *  Mounted by every admin page; ROLE-STAFF never get it. */
export function HistoryUrlDialog() {
	const dialog = useDialogParam(SLUG, { clear: ["entity", "record"] });
	const params = useSearchParams();
	const role = useSession()?.role;
	const entries = useAuditEntries();
	const users = useUsers();
	if (role !== "ROLE-ADMIN" || !dialog.isOpen) return null;
	const entity = params?.get("entity") ?? "ProgramSettings";
	const record = params?.get("record") ?? "pgs-0001";
	const rows = historyRows(entries, {
		entity,
		recordIds: [record],
		userName: (id) => users.find((u) => u.id === id)?.FullName ?? "",
	});
	return (
		<HistoryDialog
			isOpen
			onOpenChange={dialog.onOpenChange}
			rows={rows}
			slug={SLUG}
			title={`History: ${recordName(entity, record)}`}
		/>
	);
}
