"use client";

import { useState } from "react";
import { logAudit } from "@/entities/audit-entry";
import { allCases, updateCase } from "@/entities/case";
import { type Client, clientTitleName, updateClient } from "@/entities/client";
import { allClientTrustTransactions } from "@/entities/client-trust-transaction";
import { allTickets } from "@/entities/ticket";
import { type MessageCode, msg } from "@/shared/lib/messages";
import { useSession } from "@/shared/lib/session";
import { ReasonDialog, toast } from "@/shared/ui";

/** Reasons a client cannot be deleted (BR-CLI-06): trust transactions (CBR-02), then tickets still active (CBR-03). */
export function deleteBlockers(client: Client): MessageCode[] {
	const blockers: MessageCode[] = [];
	if (allClientTrustTransactions().some((t) => t.fkClientID === client.id))
		blockers.push("MSG_CLI_E04");
	if (allTickets().some((t) => t.fkClientID === client.id && !t.ynDeleted))
		blockers.push("MSG_CLI_E03");
	return blockers;
}

/** Why "Delete Client" is dimmed, or undefined when the client can be deleted. */
export function deleteBlockedReason(client: Client): string | undefined {
	const blockers = deleteBlockers(client);
	return blockers.length ? blockers.map((m) => msg(m)).join(" ") : undefined;
}

/** Soft delete with a reason: `request(client)` opens the reason box, `dialog` goes in the page. */
export function useDeleteClient(options: { onDeleted?: () => void } = {}) {
	const session = useSession();
	const [target, setTarget] = useState<Client | null>(null);

	const request = (client: Client) => {
		if (deleteBlockers(client).length > 0) return;
		setTarget(client);
	};

	const dialog = (
		<ReasonDialog
			confirmLabel="Delete Client"
			isOpen={target !== null}
			message={msg("MSG_CLI_C02")}
			onConfirm={(reason) => {
				if (!target) return false;
				if (deleteBlockers(target).length > 0) return false;
				const userId = session?.id ?? "";
				updateClient(target.id, { ynDeleted: true });
				for (const c of allCases()) {
					if (c.fkClientID === target.id && !c.ynDeleted)
						updateCase(c.id, { ynDeleted: true });
				}
				logAudit({
					entity: "Client",
					recordId: target.id,
					action: "Soft-deleted",
					reason,
					userId,
				});
				toast.success("Client deleted");
				options.onDeleted?.();
			}}
			onOpenChange={(open) => {
				if (!open) setTarget(null);
			}}
			slug="clients-delete"
			title={`Delete Client${target ? `: ${clientTitleName(target)}` : ""}`}
			tone="danger"
		/>
	);

	return { request, dialog };
}
