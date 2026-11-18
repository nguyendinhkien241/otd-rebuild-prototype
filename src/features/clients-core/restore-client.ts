import { logAudit } from "@/entities/audit-entry";
import { allCases, updateCase } from "@/entities/case";
import { type Client, updateClient } from "@/entities/client";

/** Restore a soft-deleted client and the cases that were deleted with it; audit "Restored". */
export function restoreClient(client: Client, userId: string): void {
	updateClient(client.id, { ynDeleted: false });
	for (const c of allCases()) {
		if (c.fkClientID === client.id && c.ynDeleted)
			updateCase(c.id, { ynDeleted: false });
	}
	logAudit({
		entity: "Client",
		recordId: client.id,
		action: "Restored",
		userId,
	});
}
