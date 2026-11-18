"use client";

import { type ReactNode, useState } from "react";
import { logAudit } from "@/entities/audit-entry";
import { useCaseTasks } from "@/entities/case-task";
import {
	type CaseTaskDescription,
	updateCaseTaskDescription,
} from "@/entities/case-task-description";
import {
	type InitialTasks,
	InitialTasksTicketTypeLabels,
	updateInitialTasks,
} from "@/entities/initial-tasks";
import { msg } from "@/shared/lib/messages";
import { useSession } from "@/shared/lib/session";
import { ReasonDialog, toast } from "@/shared/ui";

const key = (s: string) => s.trim().toLowerCase();

/** BR-TSK-09: a description is used when any task (deleted ones too) carries its wording. */
export function useDescriptionUsage() {
	const tasks = useCaseTasks();
	return {
		isUsed: (d: Pick<CaseTaskDescription, "CaseTaskDescription">) =>
			tasks.some((t) => key(t.TaskDescription) === key(d.CaseTaskDescription)),
		/** An Open task that is not deleted still carries the wording (MSG_TSK_W02). */
		hasOpenTask: (text: string) =>
			tasks.some(
				(t) =>
					!t.ynDeleted &&
					!t.DateCompleted &&
					key(t.TaskDescription) === key(text),
			),
	};
}

/** Delete a catalog description (soft, with a reason). `request(d)` checks `MSG_TSK_E07` first. */
export function useDeleteDescription(options: { onDone?: () => void } = {}): {
	request: (d: CaseTaskDescription) => void;
	blockerMessage: (d: CaseTaskDescription) => string | undefined;
	dialog: ReactNode;
} {
	const userId = useSession()?.id ?? "";
	const usage = useDescriptionUsage();
	const [target, setTarget] = useState<CaseTaskDescription | null>(null);
	const blockerMessage = (d: CaseTaskDescription) =>
		usage.isUsed(d) ? msg("MSG_TSK_E07") : undefined;
	const request = (d: CaseTaskDescription) => {
		const blocked = blockerMessage(d);
		if (blocked) {
			toast.error(blocked);
			return;
		}
		setTarget(d);
	};
	const dialog = (
		<ReasonDialog
			confirmLabel="Delete Description"
			isOpen={target !== null}
			message={
				target ? (
					<span>
						Delete the task description{" "}
						<span className="text-fg font-medium">
							{target.CaseTaskDescription}
						</span>
						? It will no longer be offered for new tasks.
					</span>
				) : null
			}
			onConfirm={(reason) => {
				if (!target || usage.isUsed(target)) return false;
				updateCaseTaskDescription(target.id, { ynDeleted: true });
				logAudit({
					entity: "CaseTaskDescription",
					recordId: target.id,
					action: "Soft-deleted",
					reason,
					userId,
				});
				toast.success("Description deleted");
				options.onDone?.();
			}}
			onOpenChange={(open) => {
				if (!open) setTarget(null);
			}}
			slug="tasks-description-delete"
			title={`Delete Description${target ? `: ${target.CaseTaskDescription}` : ""}`}
			tone="danger"
		/>
	);
	return { request, blockerMessage, dialog };
}

/** Delete an initial task template (soft, with a reason). */
export function useDeleteInitialTask(options: { onDone?: () => void } = {}): {
	request: (t: InitialTasks) => void;
	dialog: ReactNode;
} {
	const userId = useSession()?.id ?? "";
	const [target, setTarget] = useState<InitialTasks | null>(null);
	const dialog = (
		<ReasonDialog
			confirmLabel="Delete Initial Task"
			isOpen={target !== null}
			message={
				target ? (
					<span>
						Delete the initial task{" "}
						<span className="text-fg font-medium">
							{target.TaskDescription}
						</span>{" "}
						for {InitialTasksTicketTypeLabels[target.TicketType]} tickets? Tasks
						already created from it stay.
					</span>
				) : null
			}
			onConfirm={(reason) => {
				if (!target) return false;
				updateInitialTasks(target.id, { ynDeleted: true });
				logAudit({
					entity: "InitialTasks",
					recordId: target.id,
					action: "Soft-deleted",
					reason,
					userId,
				});
				toast.success("Initial task deleted");
				options.onDone?.();
			}}
			onOpenChange={(open) => {
				if (!open) setTarget(null);
			}}
			slug="tasks-initial-task-delete"
			title={`Delete Initial Task${target ? `: ${target.TaskDescription}` : ""}`}
			tone="danger"
		/>
	);
	return { request: setTarget, dialog };
}
