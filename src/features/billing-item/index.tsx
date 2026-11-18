"use client";

import { useState } from "react";
import { logAudit } from "@/entities/audit-entry";
import {
	createBillableItem,
	updateBillableItem,
	useBillableItems,
} from "@/entities/billable-item";
import { msg } from "@/shared/lib/messages";
import { useSession } from "@/shared/lib/session";
import { useDialogParam } from "@/shared/lib/use-dialog-param";
import {
	CAD,
	Checkbox,
	type FieldErrorRef,
	FieldSpan,
	FormDialog,
	FormSection,
	NumberField,
	TextField,
	toast,
} from "@/shared/ui";

export interface BillingItemDialogProps {
	/** `?id=<id>`: edit that item; empty or unknown: add a new one. */
	itemId?: string;
	/** The item is in use (BR-BIL-20): Delete is dimmed with MSG_GLOBAL_E24. */
	isUsed: boolean;
	onRequestDelete: (itemId: string) => void;
}

const F = {
	description: "input-billing-item-description",
	flatRate: "input-billing-item-flat-rate",
} as const;

/** Add or edit a BillableItem (REQ-BIL-14). Opens with `?dialog=billing-item[&id=<id>]`. */
export function BillingItemDialog(props: BillingItemDialogProps) {
	const dialog = useDialogParam("billing-item", { clear: ["id"] });
	if (!dialog.isOpen) return null;
	return (
		<ItemDialogBody
			{...props}
			key={props.itemId ?? "new"}
			onClose={dialog.close}
			onOpenChange={dialog.onOpenChange}
		/>
	);
}

function ItemDialogBody({
	itemId,
	isUsed,
	onRequestDelete,
	onClose,
	onOpenChange,
}: BillingItemDialogProps & {
	onClose: () => void;
	onOpenChange: (open: boolean) => void;
}) {
	const userId = useSession()?.id ?? "";
	const items = useBillableItems();
	const existing = itemId
		? items.find((i) => i.id === itemId && !i.ynDeleted)
		: undefined;

	const [description, setDescription] = useState(existing?.Description ?? "");
	const [flatRate, setFlatRate] = useState(existing?.FlatRate ?? 0);
	const [detailed, setDetailed] = useState(existing?.DetailedDescription ?? "");
	const [preLicence, setPreLicence] = useState(existing?.ynPreLicence ?? false);
	const [active, setActive] = useState(existing?.ynActive ?? true);
	const [errors, setErrors] = useState<FieldErrorRef[]>([]);
	const [rateError, setRateError] = useState<string | undefined>();
	const invalid = (field: string) => errors.some((e) => e.field === field);

	const submit = () => {
		const missing: FieldErrorRef[] = [];
		if (description.trim() === "")
			missing.push({ field: F.description, label: "Description" });
		let rateText: string | undefined;
		if (Number.isNaN(flatRate))
			missing.push({ field: F.flatRate, label: "Flat Rate" });
		else if (flatRate < 0) {
			missing.push({ field: F.flatRate, label: "Flat Rate" });
			rateText = `Flat Rate ${msg("MSG_GLOBAL_E31")}`;
		}
		setErrors(missing);
		setRateError(rateText);
		if (missing.length) return;

		const fields = {
			Description: description.trim(),
			FlatRate: flatRate,
			DetailedDescription: detailed.trim() || undefined,
			ynPreLicence: preLicence,
			ynActive: active,
		};
		if (existing) {
			updateBillableItem(existing.id, fields);
			for (const field of Object.keys(fields) as (keyof typeof fields)[])
				if ((fields[field] ?? undefined) !== (existing[field] ?? undefined))
					logAudit({
						entity: "BillableItem",
						recordId: existing.id,
						action: "Updated",
						field,
						oldValue: existing[field],
						newValue: fields[field],
						userId,
					});
		} else {
			const created = createBillableItem({ ...fields, ynDeleted: false });
			logAudit({
				entity: "BillableItem",
				recordId: created.id,
				action: "Created",
				userId,
			});
		}
		toast.success("Billable item saved");
		onClose();
	};

	return (
		<FormDialog
			deleteDisabledReason={isUsed ? msg("MSG_GLOBAL_E24") : undefined}
			errors={errors}
			isDeleteDisabled={isUsed}
			isOpen
			onDelete={existing ? () => onRequestDelete(existing.id) : undefined}
			onOpenChange={(open) => {
				if (!open) setErrors([]);
				onOpenChange(open);
			}}
			onSubmit={submit}
			size="md"
			slug="billing-item"
			title={existing ? "Edit Billable Item" : "New Billable Item"}
		>
			<FormSection title="Billable item">
				<FieldSpan span={6}>
					<TextField
						data-testid={F.description}
						isInvalid={invalid(F.description)}
						isRequired
						label="Description"
						maxLength={150}
						onChange={setDescription}
						value={description}
					/>
				</FieldSpan>
				<FieldSpan span={3}>
					<NumberField
						data-testid={F.flatRate}
						description="0 means auto-billing creates no line."
						error={rateError}
						formatOptions={CAD}
						isInvalid={invalid(F.flatRate)}
						isRequired
						label="Flat Rate"
						minValue={0}
						onChange={setFlatRate}
						value={flatRate}
					/>
				</FieldSpan>
				<FieldSpan span={6}>
					<TextField
						data-testid="input-billing-item-detailed-description"
						label="Detailed Description"
						maxLength={200}
						multiline
						onChange={setDetailed}
						value={detailed}
					/>
				</FieldSpan>
				<FieldSpan span={3}>
					<Checkbox
						data-testid="input-billing-item-pre-licence"
						isSelected={preLicence}
						onChange={setPreLicence}
					>
						Pre-Licence
					</Checkbox>
				</FieldSpan>
				<FieldSpan span={3}>
					<Checkbox
						data-testid="input-billing-item-active"
						isSelected={active}
						onChange={setActive}
					>
						Active
					</Checkbox>
				</FieldSpan>
			</FormSection>
		</FormDialog>
	);
}
