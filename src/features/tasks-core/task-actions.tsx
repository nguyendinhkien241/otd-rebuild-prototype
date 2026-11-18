"use client";

import { type ReactNode, useState } from "react";
import { logAudit } from "@/entities/audit-entry";
import { type CaseTask, updateCaseTask } from "@/entities/case-task";
import type { CaseTaskDescription } from "@/entities/case-task-description";
import { useTickets } from "@/entities/ticket";
import {
	type TicketBillable,
	useTicketBillables,
} from "@/entities/ticket-billable";
import { msg } from "@/shared/lib/messages";
import { useSession } from "@/shared/lib/session";
import { ReasonDialog, toast } from "@/shared/ui";
import { taskStatus } from "./task-queries";

/** A task keeps its auto-bill line while the line is not deleted (BR-TSK-10); a reopened task keeps it too. */
export function hasAutoBillLine(
	task: Pick<CaseTask, "id">,
	billables: readonly TicketBillable[],
): boolean {
	return billables.some((b) => b.fkCaseTaskID === task.id && !b.ynDeleted);
}

/** First rule that stops deleting a task: a Complete task (BR-TSK-03), then a live auto-bill line (BR-TSK-10). */
export function deleteBlocker(
	task: CaseTask,
	billables: readonly TicketBillable[],
): "MSG_TSK_E04" | "MSG_TSK_E08" | undefined {
	if (taskStatus(task) === "Complete") return "MSG_TSK_E04";
	if (hasAutoBillLine(task, billables)) return "MSG_TSK_E08";
	return undefined;
}

/** BR-TSK-06: the description, trimmed and case-insensitive, is in the catalog (a deactivated entry still matches). */
export function descriptionInCatalog(
	text: string,
	descriptions: readonly CaseTaskDescription[],
): CaseTaskDescription | undefined {
	const key = text.trim().toLowerCase();
	if (!key) return undefined;
	return descriptions.find(
		(d) => !d.ynDeleted && d.CaseTaskDescription.trim().toLowerCase() === key,
	);
}

/** Reopen (REQ-TSK-04, BR-TSK-04): clears the completion date and time, keeps who completed it. */
export function reopenTask(task: CaseTask, userId: string): void {
	updateCaseTask(task.id, {
		DateCompleted: undefined,
		TimeCompleted: undefined,
	});
	logAudit({
		entity: "CaseTask",
		recordId: task.id,
		action: "Reopened",
		userId,
	});
	toast.success("Task reopened");
}

/** Delete Task (REQ-TSK-05): checks the blockers first, then asks for a reason in a `ReasonDialog`.
 *  `request(task)` from a row or a dialog; render `dialog` once in the page or widget. */
export function useDeleteTask(options: { onDone?: () => void } = {}): {
	request: (task: CaseTask) => void;
	/** The `MSG_TSK_E04` or `MSG_TSK_E08` text when deleting is blocked, else undefined. */
	blockerMessage: (task: CaseTask) => string | undefined;
	dialog: ReactNode;
} {
	const userId = useSession()?.id ?? "";
	const billables = useTicketBillables();
	const tickets = useTickets();
	const [target, setTarget] = useState<CaseTask | null>(null);

	const blockerMessage = (task: CaseTask) => {
		const code = deleteBlocker(task, billables);
		return code ? msg(code) : undefined;
	};
	const request = (task: CaseTask) => {
		const blocked = blockerMessage(task);
		if (blocked) {
			toast.error(blocked);
			return;
		}
		setTarget(task);
	};
	const pot = tickets.find((t) => t.id === target?.fkTicketID)?.POT;

	const dialog = (
		<ReasonDialog
			confirmLabel="Delete Task"
			isOpen={target !== null}
			message={
				<div className="flex flex-col gap-1.5">
					<span>{msg("MSG_TSK_C01")}</span>
					{target ? (
						<span className="text-fg-muted">
							{[pot, target.TaskDescription].filter(Boolean).join(", ")}
						</span>
					) : null}
				</div>
			}
			onConfirm={(reason) => {
				if (!target) return false;
				if (deleteBlocker(target, billables)) return false;
				updateCaseTask(target.id, { ynDeleted: true });
				logAudit({
					entity: "CaseTask",
					recordId: target.id,
					action: "Soft-deleted",
					reason,
					userId,
				});
				toast.success("Task deleted");
				options.onDone?.();
			}}
			onOpenChange={(open) => {
				if (!open) setTarget(null);
			}}
			slug="tasks-task-delete"
			title={`Delete Task${target ? `: ${target.TaskDescription}` : ""}`}
			tone="danger"
		/>
	);
	return { request, blockerMessage, dialog };
}
