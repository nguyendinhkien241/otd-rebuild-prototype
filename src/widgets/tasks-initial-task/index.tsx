"use client";

import { useSearchParams } from "next/navigation";
import { useState } from "react";
import {
	createInitialTasks,
	getInitialTasks,
	type InitialTasks,
	InitialTasksTicketTypeLabels,
	InitialTasksTicketTypeValues,
	updateInitialTasks,
	useInitialTasks,
} from "@/entities/initial-tasks";
import {
	useActiveDescriptions,
	useDeleteInitialTask,
} from "@/features/tasks-core";
import { msg } from "@/shared/lib/messages";
import { useSession } from "@/shared/lib/session";
import { useDialogParam } from "@/shared/lib/use-dialog-param";
import {
	type FieldErrorRef,
	FieldSpan,
	FormDialog,
	FormSection,
	NumberField,
	Select,
	type SelectOption,
	toast,
} from "@/shared/ui";

const SLUG = "tasks-initial-task";
const F = {
	part: "select-initial-task-ticket-part",
	description: "select-initial-task-description",
	days: "input-initial-task-number-of-days",
} as const;

const PART_OPTIONS: SelectOption[] = InitialTasksTicketTypeValues.map((v) => ({
	id: v,
	label: InitialTasksTicketTypeLabels[v],
}));

const same = (a: string, b: string) =>
	a.trim().toLowerCase() === b.trim().toLowerCase();

function InitialTaskForm({
	row,
	onClose,
}: {
	row: InitialTasks | undefined;
	onClose: () => void;
}) {
	const all = useInitialTasks();
	const catalog = useActiveDescriptions();
	const deleter = useDeleteInitialTask({ onDone: onClose });
	const [part, setPart] = useState<string | null>(row?.TicketType ?? null);
	const [description, setDescription] = useState<string | null>(
		row?.TaskDescription ?? null,
	);
	const [days, setDays] = useState<number>(row ? row.NumberDays : 0);
	const [errors, setErrors] = useState<FieldErrorRef[]>([]);
	const [invalid, setInvalid] = useState<Record<string, string>>({});
	const [saving, setSaving] = useState(false);

	// the template keeps its own wording (BR-TSK-01): the current text stays selectable even if the entry was switched off
	const descriptionOptions: SelectOption[] = [
		...catalog.map((d) => ({
			id: d.CaseTaskDescription,
			label: d.CaseTaskDescription,
		})),
		...(row &&
		!catalog.some((d) => d.CaseTaskDescription === row.TaskDescription)
			? [{ id: row.TaskDescription, label: row.TaskDescription }]
			: []),
	];

	const clear = (field: string) => {
		setErrors((e) => e.filter((x) => x.field !== field));
		setInvalid((v) =>
			Object.fromEntries(Object.entries(v).filter(([k]) => k !== field)),
		);
	};

	const submit = () => {
		const missing: FieldErrorRef[] = [];
		const bad: Record<string, string> = {};
		if (!part) missing.push({ field: F.part, label: "Ticket Part" });
		if (!description)
			missing.push({ field: F.description, label: "Description" });
		if (Number.isNaN(days))
			missing.push({ field: F.days, label: "Number of Days" });
		else if (days < 0 || !Number.isInteger(days)) {
			missing.push({ field: F.days, label: "Number of Days" });
			bad[F.days] = msg("MSG_TSK_E06");
		}
		if (
			part &&
			description &&
			all.some(
				(t) =>
					!t.ynDeleted &&
					t.id !== row?.id &&
					t.TicketType === part &&
					same(t.TaskDescription, description),
			)
		) {
			missing.push({ field: F.description, label: "Description" });
			bad[F.description] = msg("MSG_TSK_E05");
		}
		setErrors(missing);
		setInvalid(bad);
		if (missing.length > 0 || !part || !description) return;
		setSaving(true);
		const patch = {
			TicketType: part as InitialTasks["TicketType"],
			TaskDescription: description.slice(0, 150),
			NumberDays: days,
		};
		if (row) updateInitialTasks(row.id, patch);
		else createInitialTasks({ ...patch, ynDeleted: false });
		toast.success("Initial task saved");
		onClose();
	};

	const mark = (field: string) =>
		invalid[field]
			? { isInvalid: true, error: invalid[field] }
			: errors.some((e) => e.field === field)
				? { isInvalid: true }
				: {};

	return (
		<>
			<FormDialog
				errors={errors}
				isOpen
				isPending={saving}
				onDelete={row ? () => deleter.request(row) : undefined}
				onOpenChange={(open) => {
					if (!open) onClose();
				}}
				onSubmit={submit}
				size="md"
				slug={SLUG}
				submitLabel="Save"
				title={
					row
						? `Initial Task: ${InitialTasksTicketTypeLabels[row.TicketType]}`
						: "New Initial Task"
				}
			>
				<FormSection>
					<FieldSpan span={3}>
						<Select
							data-testid={F.part}
							isRequired
							label="Ticket Part"
							onChange={(k) => {
								setPart(k === null ? null : String(k));
								clear(F.part);
								clear(F.description);
							}}
							options={PART_OPTIONS}
							value={part}
							{...mark(F.part)}
						/>
					</FieldSpan>
					<FieldSpan span={3}>
						<Select
							data-testid={F.description}
							isRequired
							label="Description"
							onChange={(k) => {
								setDescription(k === null ? null : String(k));
								clear(F.description);
							}}
							options={descriptionOptions}
							value={description}
							{...mark(F.description)}
						/>
					</FieldSpan>
					<FieldSpan span={2}>
						<NumberField
							data-testid={F.days}
							formatOptions={{ maximumFractionDigits: 0 }}
							isRequired
							label="Number of Days"
							onChange={(v) => {
								setDays(v);
								if (!Number.isNaN(v) && v >= 0) clear(F.days);
							}}
							value={days}
							{...mark(F.days)}
						/>
					</FieldSpan>
				</FormSection>
			</FormDialog>
			{deleter.dialog}
		</>
	);
}

/** Initial Task template (REQ-TSK-10, ROLE-ADMIN). Opens with `?dialog=tasks-initial-task&id=new` or `&id=<id>`;
 *  ROLE-STAFF never gets it. */
export function TasksInitialTaskDialog() {
	const params = useSearchParams();
	const role = useSession()?.role;
	const dialog = useDialogParam(SLUG, { clear: ["id"] });
	const id = params?.get("id") ?? "new";
	if (!dialog.isOpen || !id || role !== "ROLE-ADMIN") return null;
	const row = id === "new" ? undefined : getInitialTasks(id);
	if (id !== "new" && (!row || row.ynDeleted)) return null;
	return <InitialTaskForm key={id} onClose={dialog.close} row={row} />;
}
