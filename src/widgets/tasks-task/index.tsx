"use client";

import { parseDate, parseTime } from "@internationalized/date";
import { useSearchParams } from "next/navigation";
import { useRef, useState } from "react";
import { useCases } from "@/entities/case";
import {
	type CaseTask,
	createCaseTask,
	getCaseTask,
	updateCaseTask,
} from "@/entities/case-task";
import { useCaseTaskDescriptions } from "@/entities/case-task-description";
import { useClients } from "@/entities/client";
import { useTickets } from "@/entities/ticket";
import { useUsers } from "@/entities/user";
import {
	announceTask,
	descriptionInCatalog,
	isOverdue,
	personName,
	reopenTask,
	taskStatus,
	useActiveDescriptions,
	useDeleteTask,
	useDescriptionOptions,
	useTicketOptions,
	useUserOptions,
} from "@/features/tasks-core";
import { formatDate, formatDateTime, localDate } from "@/shared/lib/format";
import { msg } from "@/shared/lib/messages";
import { useSession } from "@/shared/lib/session";
import { useDialogParam } from "@/shared/lib/use-dialog-param";
import {
	Badge,
	Banner,
	Button,
	Checkbox,
	ComboBox,
	ConfirmDialog,
	DatePicker,
	type DateValue,
	type FieldErrorRef,
	FieldSpan,
	FormDialog,
	FormSection,
	type Key,
	Mono,
	ReadOnlyField,
	Select,
	type SelectOption,
	TextField,
	TimeField,
	type TimeValue,
	toast,
} from "@/shared/ui";

const SLUG = "tasks-task";
const UNASSIGNED = "unassigned";
const UNASSIGNED_OPTION: SelectOption[] = [
	{ id: UNASSIGNED, label: "Unassigned" },
];

const F = {
	ticket: "input-task-ticket",
	description: "input-task-description",
	dueDate: "input-task-due-date",
} as const;

interface Draft {
	ticketId: string | null;
	description: string;
	dueDate: DateValue | null;
	dueTime: TimeValue | null;
	assignTo: string;
	showOnHistory: boolean;
	notes: string;
}

/** SCR-TSK-01 sets no default for "Assign To" on a new task, so it starts as the signed-in user (BR-TSK-07 then
 *  replaces it when a catalog description is picked). */
function toDraft(
	task: CaseTask | undefined,
	ticketId: string | null,
	userId: string,
): Draft {
	return {
		ticketId: task?.fkTicketID ?? ticketId,
		description: task?.TaskDescription ?? "",
		dueDate: task?.DateDue ? parseDate(task.DateDue) : null,
		dueTime: parseTime(task?.TimeDue ?? "09:00"),
		assignTo: task ? (task.fkUserToID ?? UNASSIGNED) : userId || UNASSIGNED,
		showOnHistory: task?.ynShowOnCaseHistory ?? false,
		notes: task?.CaseNotes ?? "",
	};
}

function fingerprint(d: Draft): string {
	return JSON.stringify([
		d.ticketId,
		d.description.trim(),
		d.dueDate?.toString() ?? "",
		d.dueTime?.toString() ?? "",
		d.assignTo,
		d.showOnHistory,
		d.notes.trim(),
	]);
}

interface Errors {
	missing: FieldErrorRef[];
	invalid: Record<string, string>;
}
const NO_ERRORS: Errors = { missing: [], invalid: {} };

function fieldError(errors: Errors, id: string) {
	const message = errors.invalid[id];
	if (message) return { isInvalid: true, error: message };
	if (errors.missing.some((m) => m.field === id)) return { isInvalid: true };
	return {};
}

function TaskForm({
	taskId,
	ticketParam,
	onClose,
	onComplete,
}: {
	taskId: string | null;
	ticketParam: string | null;
	onClose: () => void;
	onComplete: (id: string) => void;
}) {
	const session = useSession();
	const userId = session?.id ?? "";
	const isAdmin = session?.role === "ROLE-ADMIN";
	const users = useUsers();
	const tickets = useTickets();
	const cases = useCases();
	const clients = useClients();
	const catalog = useCaseTaskDescriptions();
	const activeCatalog = useActiveDescriptions();
	const ticketOptions = useTicketOptions();
	const descriptionOptions = useDescriptionOptions();

	// the task is read once at open: after Save the dialog must not redraw with the new data before it closes
	const [task, setTask] = useState<CaseTask | undefined>(() =>
		taskId ? getCaseTask(taskId) : undefined,
	);
	const [initial] = useState(() => toDraft(task, ticketParam, userId));
	const [draft, setDraft] = useState<Draft>(initial);
	const [errors, setErrors] = useState<Errors>(NO_ERRORS);
	const [saving, setSaving] = useState(false);
	const [warnNotInCatalog, setWarnNotInCatalog] = useState(false);
	const assignTouched = useRef(false);

	const userOptions = useUserOptions(task?.fkUserToID, UNASSIGNED_OPTION);
	const deleter = useDeleteTask({ onDone: onClose });

	const isNew = !task;
	const isComplete = task ? taskStatus(task) === "Complete" : false;
	const ticketLocked = Boolean(task || ticketParam);
	const ticket = tickets.find((t) => t.id === draft.ticketId);
	const kase = cases.find((c) => c.id === ticket?.fkTicketFileNumberID);
	const client = personName(clients.find((c) => c.id === ticket?.fkClientID));
	const userName = (id?: string) => users.find((u) => u.id === id)?.FullName;

	const set = <K extends keyof Draft>(key: K, value: Draft[K]) =>
		setDraft((d) => ({ ...d, [key]: value }));
	const clearError = (field: string) =>
		setErrors((e) => ({
			missing: e.missing.filter((m) => m.field !== field),
			invalid: Object.fromEntries(
				Object.entries(e.invalid).filter(([k]) => k !== field),
			),
		}));

	const validate = (): boolean => {
		if (isComplete) return true;
		const missing: FieldErrorRef[] = [];
		const invalid: Record<string, string> = {};
		if (!draft.ticketId) missing.push({ field: F.ticket, label: "Ticket" });
		if (!draft.description.trim()) {
			missing.push({ field: F.description, label: "Description" });
			invalid[F.description] = msg("MSG_TSK_E01");
		}
		if (!draft.dueDate) {
			missing.push({ field: F.dueDate, label: "Due Date" });
			invalid[F.dueDate] = msg("MSG_TSK_E02");
		}
		setErrors({ missing, invalid });
		if (missing.length > 0) return false;
		return true;
	};

	const persist = (): CaseTask | undefined => {
		setSaving(true);
		if (isComplete && task) {
			// BR-TSK-03: only Notes and "Show on case history" change on a Complete task
			return updateCaseTask(task.id, {
				ynShowOnCaseHistory: draft.showOnHistory,
				CaseNotes: draft.notes.trim() || undefined,
			});
		}
		const due = draft.dueDate?.toString();
		const patch = {
			TaskDescription: draft.description.trim(),
			DateDue: due,
			TimeDue: draft.dueTime ? draft.dueTime.toString().slice(0, 5) : undefined,
			ReminderDate: due,
			fkUserToID: draft.assignTo === UNASSIGNED ? undefined : draft.assignTo,
			CaseNotes: draft.notes.trim() || undefined,
			ynShowOnCaseHistory: draft.showOnHistory,
		};
		if (task) return updateCaseTask(task.id, patch);
		if (!draft.ticketId) return undefined;
		return createCaseTask({
			...patch,
			fkTicketID: draft.ticketId,
			DateEntered: localDate(),
			ynDeleted: false,
		});
	};

	const finish = () => {
		const saved = persist();
		// the list page changes its filters when the saved task would not show; one toast says both
		const note = saved ? announceTask(saved.id) : undefined;
		toast.success(note ? `Task saved. ${note}` : "Task saved");
		onClose();
	};

	const submit = () => {
		if (!validate()) return;
		const changedText =
			isNew || draft.description.trim() !== initial.description.trim();
		if (
			!isComplete &&
			changedText &&
			!descriptionInCatalog(draft.description, catalog)
		) {
			setWarnNotInCatalog(true);
			return;
		}
		finish();
	};

	const complete = () => {
		if (!task) return;
		if (fingerprint(draft) === fingerprint(initial)) {
			onComplete(task.id);
			return;
		}
		// unsaved changes are saved first (same checks as Save); an error stays here and does not open Complete
		if (!validate()) return;
		persist();
		toast.success("Task saved");
		onComplete(task.id);
	};

	const reopen = () => {
		if (!task) return;
		reopenTask(task, userId);
		setTask(getCaseTask(task.id));
	};

	const pickDescription = (key: Key | null) => {
		const row = activeCatalog.find((d) => d.id === key);
		if (!row) return;
		setDraft((d) => ({
			...d,
			description: row.CaseTaskDescription,
			// BR-TSK-07: the default user fills "Assign To" (empty when the entry has none or that user is inactive),
			// unless the user already chose
			assignTo: assignTouched.current
				? d.assignTo
				: row.fkDefaultUserID &&
						users.find((u) => u.id === row.fkDefaultUserID)?.ynIsActive
					? row.fkDefaultUserID
					: UNASSIGNED,
		}));
		clearError(F.description);
	};

	const initialCatalogKey = activeCatalog.find(
		(d) => d.CaseTaskDescription === initial.description,
	)?.id;
	const lockReason = isComplete ? msg("MSG_TSK_E04") : undefined;
	const blocked = task ? deleter.blockerMessage(task) : undefined;
	const completedAt =
		task?.DateCompleted && task.TimeCompleted
			? formatDateTime(`${task.DateCompleted}T${task.TimeCompleted}`)
			: formatDate(task?.DateCompleted);

	const title = ticket
		? `${isNew ? "New Case Task" : "Case Task"}: ${ticket.POT}`
		: "New Case Task";

	return (
		<>
			<FormDialog
				deleteDisabledReason={blocked}
				deleteLabel="Delete Task"
				errors={errors.missing}
				extraActions={
					task && !isComplete ? (
						<Button
							data-testid="tasks-task-btn-complete"
							onPress={complete}
							variant="secondary"
						>
							Complete
						</Button>
					) : task && isComplete && isAdmin ? (
						<Button
							data-testid="tasks-task-btn-reopen"
							onPress={reopen}
							variant="secondary"
						>
							Reopen
						</Button>
					) : null
				}
				isDeleteDisabled={Boolean(blocked)}
				isOpen
				isPending={saving}
				onDelete={task ? () => deleter.request(task) : undefined}
				onOpenChange={(open) => {
					if (!open) onClose();
				}}
				onSubmit={submit}
				size="md"
				slug={SLUG}
				submitLabel="Save"
				title={title}
			>
				<FormSection>
					{lockReason ? (
						<div className="col-span-6">
							<Banner data-testid="banner-tasks-task-complete" tone="info">
								{lockReason}
							</Banner>
						</div>
					) : null}
					<FieldSpan span={6}>
						{ticketLocked ? (
							<div data-testid={F.ticket}>
								<ReadOnlyField label="Ticket">
									<span className="flex min-w-0 items-center gap-3">
										<Mono>{ticket?.POT}</Mono>
										{task ? (
											<span className="flex shrink-0 items-center gap-1.5">
												<Badge tone={isComplete ? "closed" : "open"}>
													{isComplete ? "Complete" : "Open"}
												</Badge>
												{isOverdue(task) ? (
													<Badge tone="danger">Overdue</Badge>
												) : null}
											</span>
										) : null}
										<span className="text-fg-muted truncate">
											{[kase ? `File ${kase.FileNumber}` : "", client]
												.filter(Boolean)
												.join(", ")}
										</span>
									</span>
								</ReadOnlyField>
							</div>
						) : (
							<ComboBox
								data-testid={F.ticket}
								isRequired
								label="Ticket"
								onSelectionChange={(k) => {
									set("ticketId", k === null ? null : String(k));
									clearError(F.ticket);
								}}
								options={ticketOptions}
								placeholder="Choose a ticket"
								selectedKey={draft.ticketId}
								{...fieldError(errors, F.ticket)}
							/>
						)}
					</FieldSpan>
					<FieldSpan span={6}>
						<ComboBox
							allowsCustomValue
							data-testid={F.description}
							defaultSelectedKey={initialCatalogKey ?? null}
							inputValue={draft.description}
							isDisabled={isComplete}
							isRequired
							label="Description"
							onInputChange={(v) => {
								set("description", v.slice(0, 150));
								if (v.trim()) clearError(F.description);
							}}
							onSelectionChange={pickDescription}
							options={descriptionOptions}
							placeholder="Choose a description"
							{...fieldError(errors, F.description)}
						/>
					</FieldSpan>
					<FieldSpan span={2}>
						<ReadOnlyField label="Date Entered">
							<span
								className="tabular-nums"
								data-testid="input-task-date-entered"
							>
								{formatDate(task?.DateEntered ?? localDate())}
							</span>
						</ReadOnlyField>
					</FieldSpan>
					<FieldSpan span={2}>
						<DatePicker
							data-testid={F.dueDate}
							isDisabled={isComplete}
							isRequired
							label="Due Date"
							onChange={(v) => {
								set("dueDate", v);
								if (v) clearError(F.dueDate);
							}}
							value={draft.dueDate}
							{...fieldError(errors, F.dueDate)}
						/>
					</FieldSpan>
					<FieldSpan span={2}>
						<TimeField
							data-testid="input-task-due-time"
							isDisabled={isComplete}
							label="Due Time"
							onChange={(v) => set("dueTime", v)}
							value={draft.dueTime}
						/>
					</FieldSpan>
					<FieldSpan span={3}>
						<Select
							data-testid="select-task-assign-to"
							isDisabled={isComplete}
							label="Assign To"
							onChange={(k) => {
								assignTouched.current = true;
								set("assignTo", k === null ? UNASSIGNED : String(k));
							}}
							options={userOptions}
							value={draft.assignTo}
						/>
					</FieldSpan>
					<FieldSpan span={3}>
						<div className="pt-6">
							<Checkbox
								data-testid="input-task-show-on-case-history"
								isSelected={draft.showOnHistory}
								onChange={(v) => set("showOnHistory", v)}
							>
								Show on case history
							</Checkbox>
						</div>
					</FieldSpan>
					<FieldSpan span={6}>
						<TextField
							data-testid="input-task-notes"
							label="Notes"
							maxLength={250}
							multiline
							onChange={(v) => set("notes", v)}
							value={draft.notes}
						/>
					</FieldSpan>
					{isComplete || task?.fkUserID ? (
						<>
							{isComplete ? (
								<FieldSpan span={3}>
									<ReadOnlyField label="Completed">
										<span
											className="tabular-nums"
											data-testid="input-task-completed"
										>
											{completedAt}
										</span>
									</ReadOnlyField>
								</FieldSpan>
							) : null}
							<FieldSpan span={3}>
								<ReadOnlyField label="Completed By:">
									<span data-testid="input-task-completed-by">
										{userName(task?.fkUserID)}
									</span>
								</ReadOnlyField>
							</FieldSpan>
						</>
					) : null}
				</FormSection>
			</FormDialog>
			<ConfirmDialog
				confirmLabel="Save anyway"
				data-testid="dlg-tasks-task-save-anyway"
				isOpen={warnNotInCatalog}
				message={msg("MSG_TSK_W01")}
				onConfirm={finish}
				onOpenChange={setWarnNotInCatalog}
				title="Description Not in List"
			/>
			{deleter.dialog}
		</>
	);
}

/** Case Task (SCR-TSK-01): add, edit, assign, complete, reopen and delete one task. Opens with
 *  `?dialog=tasks-task` (new, `&ticket=<id>` pre-fills the ticket) or `&task=<id>`; a deleted task does not open. */
export function TasksTaskDialog() {
	const params = useSearchParams();
	const dialog = useDialogParam(SLUG, { clear: ["task", "ticket"] });
	const complete = useDialogParam("tasks-complete", { clear: ["task"] });
	const taskId = params?.get("task") ?? null;
	const ticketParam = params?.get("ticket") ?? null;
	const known = taskId ? getCaseTask(taskId) : undefined;
	if (!dialog.isOpen) return null;
	if (taskId && (!known || known.ynDeleted)) return null;
	return (
		<TaskForm
			key={taskId ?? "new"}
			onClose={dialog.close}
			onComplete={(id) => complete.openWith({ task: id })}
			taskId={taskId}
			ticketParam={ticketParam}
		/>
	);
}
