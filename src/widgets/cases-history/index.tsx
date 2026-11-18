"use client";

import { useSearchParams } from "next/navigation";
import { historyRows, useAuditEntries } from "@/entities/audit-entry";
import type { Case } from "@/entities/case";
import { useTickets } from "@/entities/ticket";
import { useUsers } from "@/entities/user";
import {
	auditValueLabel,
	CASE_FIELD_LABELS,
	TICKET_FIELD_LABELS,
} from "@/features/cases-core";
import { useDialogParam } from "@/shared/lib/use-dialog-param";
import { HistoryDialog } from "@/shared/ui";

/** History of the Case, or of one ticket with `?ticket=<id>` (REQ-CASE-35). Only hands data to `HistoryDialog`. */
export function CasesHistoryDialog({ caseRow }: { caseRow: Case }) {
	const dialog = useDialogParam("cases-history", { clear: ["ticket"] });
	const ticketId = useSearchParams()?.get("ticket") ?? undefined;
	const entries = useAuditEntries();
	const users = useUsers();
	const tickets = useTickets();
	const ticket = ticketId ? tickets.find((t) => t.id === ticketId) : undefined;
	const userName = (id: string) =>
		users.find((u) => u.id === id)?.FullName ?? "";
	const labels = ticket ? TICKET_FIELD_LABELS : CASE_FIELD_LABELS;
	// the log keeps data.md field names; the dialog shows the UI labels and readable values
	const rows = historyRows(entries, {
		entity: ticket ? "Ticket" : "Case",
		recordIds: [ticket ? ticket.id : caseRow.id],
		userName,
	}).map((r) => ({
		...r,
		field: r.field ? (labels[r.field] ?? r.field) : r.field,
		oldValue: auditValueLabel(r.oldValue),
		newValue: auditValueLabel(r.newValue),
	}));
	return (
		<HistoryDialog
			isOpen={dialog.isOpen}
			onOpenChange={dialog.onOpenChange}
			rows={rows}
			slug="cases-history"
			title={
				ticket
					? `Ticket ${ticket.POT} History`
					: `Case ${caseRow.FileNumber} History`
			}
		/>
	);
}
