"use client";

import { parseDate, parseTime } from "@internationalized/date";
import { useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { logAudit } from "@/entities/audit-entry";
import { useBillableItems } from "@/entities/billable-item";
import { useCases } from "@/entities/case";
import {
	type CaseTask,
	getCaseTask,
	updateCaseTask,
} from "@/entities/case-task";
import { useCaseTaskDescriptions } from "@/entities/case-task-description";
import { useClients } from "@/entities/client";
import { allInvoices, createInvoice } from "@/entities/invoice";
import { issueNumber } from "@/entities/number-sequence";
import { useProgramSettings } from "@/entities/program-settings";
import { useRateTypes } from "@/entities/rate-type";
import { createSnapShot } from "@/entities/snap-shot";
import { useTaxRates } from "@/entities/tax-rate";
import { useTickets } from "@/entities/ticket";
import {
	allTicketBillables,
	createTicketBillable,
	updateTicketBillable,
	useTicketBillables,
} from "@/entities/ticket-billable";
import {
	compareDue,
	descriptionInCatalog,
	hasAutoBillLine,
	personName,
	taskStatus,
	useTaskRows,
	useUserOptions,
} from "@/features/tasks-core";
import { formatDate, formatMoney, localDate } from "@/shared/lib/format";
import { msg } from "@/shared/lib/messages";
import { useSession } from "@/shared/lib/session";
import {
	caseIssuedTotal,
	planAutoBillLine,
	planInvoiceIssue,
} from "@/shared/lib/ticket-money";
import { useDialogParam } from "@/shared/lib/use-dialog-param";
import {
	Banner,
	Checkbox,
	ConfirmDialog,
	DatePicker,
	type DateValue,
	type FieldErrorRef,
	FieldSpan,
	FormDialog,
	FormSection,
	Link,
	Select,
	TextField,
	TimeField,
	type TimeValue,
	toast,
} from "@/shared/ui";

const SLUG = "tasks-complete";
const F = {
	date: "input-complete-date",
	time: "input-complete-time",
	by: "select-complete-by",
} as const;

interface Errors {
	missing: FieldErrorRef[];
	invalid: Record<string, string>;
}

function nowTime(): TimeValue {
	const d = new Date();
	const pad = (n: number) => String(n).padStart(2, "0");
	return parseTime(`${pad(d.getHours())}:${pad(d.getMinutes())}`);
}

function CompleteForm({
	task,
	onClose,
}: {
	task: CaseTask;
	onClose: () => void;
}) {
	const session = useSession();
	const userId = session?.id ?? "";
	const tickets = useTickets();
	const cases = useCases();
	const clients = useClients();
	const catalog = useCaseTaskDescriptions();
	const billables = useTicketBillables();
	const items = useBillableItems();
	const taxRates = useTaxRates();
	const rateTypes = useRateTypes();
	const [settings] = useProgramSettings();
	const ticket = tickets.find((t) => t.id === task.fkTicketID);
	const kase = cases.find((c) => c.id === ticket?.fkTicketFileNumberID);
	const clientLabel = personName(
		clients.find((c) => c.id === ticket?.fkClientID),
	);

	// the user who completed it before keeps the field while still active (BR-TSK-04), else the signed-in user
	const userOptions = useUserOptions(null);
	const previous = userOptions.find((o) => o.id === task.fkUserID)?.id;
	const [date, setDate] = useState<DateValue | null>(parseDate(localDate()));
	const [time, setTime] = useState<TimeValue | null>(nowTime());
	const [by, setBy] = useState<string | null>(previous ?? userId ?? null);
	const [showOnHistory, setShowOnHistory] = useState(true);
	const [notes, setNotes] = useState(task.CaseNotes ?? "");
	const [errors, setErrors] = useState<Errors>({ missing: [], invalid: {} });
	const [saving, setSaving] = useState(false);
	const [askAnyway, setAskAnyway] = useState(false);

	const clear = (field: string) =>
		setErrors((e) => ({
			missing: e.missing.filter((m) => m.field !== field),
			invalid: Object.fromEntries(
				Object.entries(e.invalid).filter(([k]) => k !== field),
			),
		}));
	const mark = (field: string) => {
		const message = errors.invalid[field];
		if (message) return { isInvalid: true, error: message };
		if (errors.missing.some((m) => m.field === field))
			return { isInvalid: true };
		return {};
	};

	const validate = (): boolean => {
		const missing: FieldErrorRef[] = [];
		const invalid: Record<string, string> = {};
		if (!date) missing.push({ field: F.date, label: "Date Completed" });
		else if (date.toString() > localDate()) {
			missing.push({ field: F.date, label: "Date Completed" });
			invalid[F.date] = msg("MSG_TSK_E03");
		} else if (date.toString() < task.DateEntered) {
			missing.push({ field: F.date, label: "Date Completed" });
			invalid[F.date] = msg("MSG_TSK_E10");
		}
		if (!time) missing.push({ field: F.time, label: "Time Completed" });
		if (!by) missing.push({ field: F.by, label: "Completed By:" });
		setErrors({ missing, invalid });
		return missing.length === 0;
	};

	/** REQ-BIL-03: one auto-bill line for the description, then its own invoice (BR-BIL-13: errors keep the task Complete). */
	const autoBill = (completed: CaseTask): number | undefined => {
		if (!ticket || !kase) return undefined;
		const r = planAutoBillLine({
			items,
			taxRates,
			defaultTaxRateId: settings?.fkTaxRateID,
			rateTypes,
			now: new Date(),
			task: completed,
			ticket,
			descriptions: catalog,
			fees: allTicketBillables(),
		});
		if (r.reason === "invalid-tax") toast.error(msg("MSG_GLOBAL_E16"));
		if (!r.draft) return undefined;
		const line = createTicketBillable({
			...r.draft,
			fkInvoiceID: undefined,
			ynDeleted: false,
			ynDeletedWithTicket: false,
		} as never);
		const caseTicketIds = tickets
			.filter((t) => t.fkTicketFileNumberID === kase.id && !t.ynDeleted)
			.map((t) => t.id);
		const plan = planInvoiceIssue({
			ticket,
			fees: [line],
			costs: [],
			capCase: kase,
			issuedTotal: caseIssuedTotal(
				caseTicketIds,
				allTicketBillables(),
				allInvoices(),
			),
			taxRates,
			nextInvoiceNumber: () => issueNumber("invoice"),
			userId,
			now: new Date(),
		});
		if (plan.error) {
			// the line stays Uninvoiced (billing, Uninvoiced list); the task is already Complete
			toast.error(msg(plan.error));
			return undefined;
		}
		const snap = createSnapShot(plan.snapshot);
		const inv = createInvoice({ ...plan.invoice, fkSnapshotID: snap.id });
		for (const { id, ...cap } of plan.feeUpdates)
			updateTicketBillable(id, { ...cap, fkInvoiceID: inv.id });
		return plan.invoiceNumber;
	};

	// what Complete will bill, shown before the user commits (same function as the real run)
	const preview =
		ticket && kase
			? planAutoBillLine({
					items,
					taxRates,
					defaultTaxRateId: settings?.fkTaxRateID,
					rateTypes,
					now: new Date(),
					task: {
						...task,
						DateCompleted: date?.toString() ?? localDate(),
						fkUserID: by ?? userId,
					},
					ticket,
					descriptions: catalog,
					fees: billables,
				})
			: undefined;

	const save = () => {
		if (!date || !time || !by) return;
		setSaving(true);
		const updated = updateCaseTask(task.id, {
			DateCompleted: date.toString(),
			TimeCompleted: time.toString().slice(0, 5),
			fkUserID: by,
			ynShowOnCaseHistory: showOnHistory,
			CaseNotes: notes.trim() || undefined,
		});
		logAudit({
			entity: "CaseTask",
			recordId: task.id,
			action: "Completed",
			userId,
		});
		const invoiceNumber = updated ? autoBill(updated) : undefined;
		if (invoiceNumber !== undefined)
			toast.success(`Task completed. Invoice ${invoiceNumber} issued.`);
		else toast.success("Task completed");
		onClose();
	};

	const submit = () => {
		if (!validate()) return;
		// MSG_TSK_C02: nothing will be billed for a description that is not in the list
		if (
			!hasAutoBillLine(task, billables) &&
			!descriptionInCatalog(task.TaskDescription, catalog)
		) {
			setAskAnyway(true);
			return;
		}
		save();
	};

	return (
		<>
			<FormDialog
				errors={errors.missing}
				isOpen
				isPending={saving}
				onOpenChange={(open) => {
					if (!open) onClose();
				}}
				onSubmit={submit}
				size="md"
				slug={SLUG}
				submitLabel="Complete"
				title={`Complete Task${ticket ? `: ${ticket.POT}` : ""}`}
			>
				<FormSection>
					<div className="text-body text-fg-muted col-span-6">
						{[
							task.TaskDescription,
							kase ? `File ${kase.FileNumber}` : "",
							clientLabel,
							task.DateDue ? `due ${formatDate(task.DateDue)}` : "",
						]
							.filter(Boolean)
							.join(", ")}
					</div>
					{preview?.draft && ticket ? (
						<div className="col-span-6">
							<Banner data-testid="banner-tasks-complete-bill" tone="info">
								Completing will add {task.TaskDescription} (
								{formatMoney(preview.draft.SubTotal)}, tax included) to ticket{" "}
								{ticket.POT} and issue an invoice.{" "}
								<Link
									data-testid="tasks-complete-link-billing"
									href={`/billing/${ticket.id}`}
								>
									Open billing for this ticket
								</Link>
							</Banner>
						</div>
					) : null}
					<FieldSpan span={3}>
						<DatePicker
							data-testid={F.date}
							isRequired
							label="Date Completed"
							onChange={(v) => {
								setDate(v);
								if (v) clear(F.date);
							}}
							value={date}
							{...mark(F.date)}
						/>
					</FieldSpan>
					<FieldSpan span={3}>
						<TimeField
							data-testid={F.time}
							isRequired
							label="Time Completed"
							onChange={(v) => {
								setTime(v);
								if (v) clear(F.time);
							}}
							value={time}
							{...mark(F.time)}
						/>
					</FieldSpan>
					<FieldSpan span={6}>
						<Select
							data-testid={F.by}
							isRequired
							label="Completed By:"
							onChange={(k) => {
								setBy(k === null ? null : String(k));
								if (k !== null) clear(F.by);
							}}
							options={userOptions}
							value={by}
							{...mark(F.by)}
						/>
					</FieldSpan>
					<FieldSpan span={6}>
						<Checkbox
							data-testid="input-complete-show-on-case-history"
							isSelected={showOnHistory}
							onChange={setShowOnHistory}
						>
							Show on case history
						</Checkbox>
					</FieldSpan>
					<FieldSpan span={6}>
						<TextField
							data-testid="input-complete-notes"
							label="Notes"
							maxLength={250}
							multiline
							onChange={setNotes}
							value={notes}
						/>
					</FieldSpan>
				</FormSection>
			</FormDialog>
			<ConfirmDialog
				confirmLabel="Complete anyway"
				data-testid="dlg-tasks-complete-anyway"
				isOpen={askAnyway}
				message={msg("MSG_TSK_C02")}
				onConfirm={save}
				onOpenChange={setAskAnyway}
				title="Description Not in List"
			/>
		</>
	);
}

/** Complete Task (SCR-TSK-02): marks an Open task Complete and, when its description has a Billable Item, adds the
 *  auto-bill line and issues its own invoice (REQ-BIL-03, so this is a widget, ruling P19). Opens with
 *  `?dialog=tasks-complete&task=<id>`; a task that is not Open closes it with MSG_TSK_E04. */
export function TasksCompleteDialog() {
	const params = useSearchParams();
	const dialog = useDialogParam(SLUG, { clear: ["task"] });
	const taskId = params?.get("task") ?? null;
	// no `?task=`: open on the earliest due Open task (mine first), so the bare URL still shows the dialog (demo only)
	const rows = useTaskRows();
	const me = useSession()?.id;
	const fallback = taskId
		? undefined
		: rows
				.filter((r) => r.status === "Open")
				.sort(
					(a, b) =>
						Number(b.task.fkUserToID === me) -
							Number(a.task.fkUserToID === me) || compareDue(a.task, b.task),
				)[0]?.task;
	const task = taskId ? getCaseTask(taskId) : fallback;
	const valid = Boolean(task && !task.ynDeleted && taskStatus(task) === "Open");
	const isOpen = dialog.isOpen;
	const close = dialog.close;
	// the task is judged once, when the dialog opens: after Complete it is no longer Open, but the dialog must not
	// turn that into an error while it closes
	const approved = useRef<string | null>(null);
	if (!isOpen) approved.current = null;
	else if (approved.current === null && task && valid)
		approved.current = task.id;
	useEffect(() => {
		if (isOpen && approved.current === null) {
			toast.error(msg("MSG_TSK_E04"));
			close();
		}
	}, [isOpen, close]);
	if (!isOpen || !task || approved.current !== task.id) return null;
	return <CompleteForm key={task.id} onClose={close} task={task} />;
}
