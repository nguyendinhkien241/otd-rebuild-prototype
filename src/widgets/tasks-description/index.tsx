"use client";

import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { useBillableItems } from "@/entities/billable-item";
import {
	type CaseTaskDescription,
	createCaseTaskDescription,
	getCaseTaskDescription,
	updateCaseTaskDescription,
	useCaseTaskDescriptions,
} from "@/entities/case-task-description";
import {
	useDeleteDescription,
	useDescriptionUsage,
	useUserOptions,
} from "@/features/tasks-core";
import { formatMoney } from "@/shared/lib/format";
import { msg } from "@/shared/lib/messages";
import { useDialogParam } from "@/shared/lib/use-dialog-param";
import {
	Checkbox,
	ConfirmDialog,
	type FieldErrorRef,
	FieldSpan,
	FormDialog,
	FormSection,
	Select,
	type SelectOption,
	TextField,
	toast,
} from "@/shared/ui";

const SLUG = "tasks-description";
const NONE = "none";
const F = "input-task-description-text";
const NO_ITEM: SelectOption[] = [{ id: NONE, label: "None" }];
const NO_USER: SelectOption[] = [{ id: NONE, label: "Unassigned" }];

const same = (a: string, b: string) =>
	a.trim().toLowerCase() === b.trim().toLowerCase();

function DescriptionForm({
	row,
	onClose,
}: {
	row: CaseTaskDescription | undefined;
	onClose: () => void;
}) {
	const all = useCaseTaskDescriptions();
	const items = useBillableItems();
	const usage = useDescriptionUsage();
	const userOptions = useUserOptions(row?.fkDefaultUserID, NO_USER);
	const deleter = useDeleteDescription({ onDone: onClose });

	const [text, setText] = useState(row?.CaseTaskDescription ?? "");
	const [item, setItem] = useState(row?.fkBillableDescriptionID ?? NONE);
	const [user, setUser] = useState(row?.fkDefaultUserID ?? NONE);
	const [active, setActive] = useState(row?.ynActive ?? true);
	const [errors, setErrors] = useState<FieldErrorRef[]>([]);
	const [fieldMsg, setFieldMsg] = useState<string | undefined>();
	const [warn, setWarn] = useState(false);
	const [saving, setSaving] = useState(false);

	// active items, plus the one already mapped even when it was switched off (D-TSK-28)
	const itemOptions: SelectOption[] = [
		...NO_ITEM,
		...items
			.filter(
				(i) =>
					!i.ynDeleted && (i.ynActive || i.id === row?.fkBillableDescriptionID),
			)
			.map((i) => ({
				id: i.id,
				label: `${i.Description}${i.ynActive ? "" : " (Inactive)"} (${formatMoney(i.FlatRate)})`,
			})),
	];

	const blocked = row ? deleter.blockerMessage(row) : undefined;

	const persist = () => {
		setSaving(true);
		const patch = {
			CaseTaskDescription: text.trim(),
			fkBillableDescriptionID: item === NONE ? undefined : item,
			fkDefaultUserID: user === NONE ? undefined : user,
			ynActive: active,
		};
		if (row) updateCaseTaskDescription(row.id, patch);
		else createCaseTaskDescription({ ...patch, ynDeleted: false });
		toast.success("Description saved");
		onClose();
	};

	const submit = () => {
		const value = text.trim();
		if (!value) {
			setErrors([{ field: F, label: "Description" }]);
			setFieldMsg(undefined);
			return;
		}
		// VAL-TSK-04: wording already in the list (trimmed, any case)
		if (
			all.some(
				(d) =>
					!d.ynDeleted &&
					d.id !== row?.id &&
					same(d.CaseTaskDescription, value),
			)
		) {
			setErrors([{ field: F, label: "Description" }]);
			setFieldMsg(msg("MSG_TSK_E05"));
			return;
		}
		setErrors([]);
		setFieldMsg(undefined);
		// BR-TSK-08: renaming an entry that Open tasks still carry
		if (
			row &&
			!same(row.CaseTaskDescription, value) &&
			usage.hasOpenTask(row.CaseTaskDescription)
		) {
			setWarn(true);
			return;
		}
		persist();
	};

	return (
		<>
			<FormDialog
				deleteDisabledReason={blocked}
				errors={errors}
				isDeleteDisabled={Boolean(blocked)}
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
						? `Task Description: ${row.CaseTaskDescription}`
						: "New Task Description"
				}
			>
				<FormSection>
					<FieldSpan span={6}>
						<TextField
							data-testid={F}
							error={fieldMsg}
							isInvalid={errors.length > 0}
							isRequired
							label="Description"
							maxLength={150}
							onChange={(v) => {
								setText(v);
								if (v.trim()) {
									setErrors([]);
									setFieldMsg(undefined);
								}
							}}
							value={text}
						/>
					</FieldSpan>
					<FieldSpan span={6}>
						<Select
							data-testid="select-task-description-billable-item"
							label="Billable Item"
							onChange={(k) => setItem(k === null ? NONE : String(k))}
							options={itemOptions}
							value={item}
						/>
					</FieldSpan>
					<FieldSpan span={3}>
						<Select
							data-testid="select-task-description-default-user"
							label="Default User"
							onChange={(k) => setUser(k === null ? NONE : String(k))}
							options={userOptions}
							value={user}
						/>
					</FieldSpan>
					<FieldSpan span={3}>
						<div className="pt-6">
							<Checkbox
								data-testid="input-task-description-active"
								isSelected={active}
								onChange={setActive}
							>
								Active
							</Checkbox>
						</div>
					</FieldSpan>
				</FormSection>
			</FormDialog>
			<ConfirmDialog
				confirmLabel="Save anyway"
				data-testid="dlg-tasks-description-save-anyway"
				isOpen={warn}
				message={msg("MSG_TSK_W02")}
				onConfirm={persist}
				onOpenChange={setWarn}
				title={`Rename Description: ${row?.CaseTaskDescription ?? ""}`}
			/>
			{deleter.dialog}
		</>
	);
}

/** Task Description (REQ-TSK-09): add or edit one catalog entry, its Billable Item and default user.
 *  Opens with `?dialog=tasks-description&id=new` or `&id=<id>`. */
export function TasksDescriptionDialog() {
	const params = useSearchParams();
	const dialog = useDialogParam(SLUG, { clear: ["id"] });
	const id = params?.get("id") ?? "new";
	if (!dialog.isOpen || !id) return null;
	const row = id === "new" ? undefined : getCaseTaskDescription(id);
	if (id !== "new" && (!row || row.ynDeleted)) return null;
	return <DescriptionForm key={id} onClose={dialog.close} row={row} />;
}
