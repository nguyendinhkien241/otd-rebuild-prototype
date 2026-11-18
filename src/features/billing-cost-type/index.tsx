"use client";

import { useState } from "react";
import { logAudit } from "@/entities/audit-entry";
import {
	createCostType,
	updateCostType,
	useCostTypes,
} from "@/entities/cost-type";
import { msg } from "@/shared/lib/messages";
import { useSession } from "@/shared/lib/session";
import { useDialogParam } from "@/shared/lib/use-dialog-param";
import {
	Checkbox,
	type FieldErrorRef,
	FieldSpan,
	FormDialog,
	FormSection,
	TextField,
	toast,
} from "@/shared/ui";

export interface BillingCostTypeDialogProps {
	/** `?id=<id>`: edit that type; empty or unknown: add a new one. */
	typeId?: string;
	/** The type is in use (BR-BIL-20): Delete is dimmed with MSG_GLOBAL_E24. */
	isUsed: boolean;
	onRequestDelete: (typeId: string) => void;
}

const DESCRIPTION = "input-billing-cost-type-description";

/** Add or edit a CostType (REQ-BIL-14). Opens with `?dialog=billing-cost-type[&id=<id>]`. */
export function BillingCostTypeDialog(props: BillingCostTypeDialogProps) {
	const dialog = useDialogParam("billing-cost-type", { clear: ["id"] });
	if (!dialog.isOpen) return null;
	return (
		<TypeDialogBody
			{...props}
			key={props.typeId ?? "new"}
			onClose={dialog.close}
			onOpenChange={dialog.onOpenChange}
		/>
	);
}

function TypeDialogBody({
	typeId,
	isUsed,
	onRequestDelete,
	onClose,
	onOpenChange,
}: BillingCostTypeDialogProps & {
	onClose: () => void;
	onOpenChange: (open: boolean) => void;
}) {
	const userId = useSession()?.id ?? "";
	const types = useCostTypes();
	const existing = typeId
		? types.find((t) => t.id === typeId && !t.ynDeleted)
		: undefined;

	const [description, setDescription] = useState(existing?.Description ?? "");
	const [taxExempt, setTaxExempt] = useState(existing?.ynTaxExempt ?? false);
	const [active, setActive] = useState(existing?.ynActive ?? true);
	const [errors, setErrors] = useState<FieldErrorRef[]>([]);

	const submit = () => {
		if (description.trim() === "") {
			setErrors([{ field: DESCRIPTION, label: "Description" }]);
			return;
		}
		setErrors([]);
		const fields = {
			Description: description.trim(),
			ynTaxExempt: taxExempt,
			ynActive: active,
		};
		if (existing) {
			updateCostType(existing.id, fields);
			for (const field of Object.keys(fields) as (keyof typeof fields)[])
				if (fields[field] !== existing[field])
					logAudit({
						entity: "CostType",
						recordId: existing.id,
						action: "Updated",
						field,
						oldValue: existing[field],
						newValue: fields[field],
						userId,
					});
		} else {
			const created = createCostType({ ...fields, ynDeleted: false });
			logAudit({
				entity: "CostType",
				recordId: created.id,
				action: "Created",
				userId,
			});
		}
		toast.success("Cost type saved");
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
			slug="billing-cost-type"
			title={existing ? "Edit Cost Type" : "New Cost Type"}
		>
			<FormSection title="Cost type">
				<FieldSpan span={6}>
					<TextField
						data-testid={DESCRIPTION}
						isInvalid={errors.length > 0}
						isRequired
						label="Description"
						maxLength={50}
						onChange={setDescription}
						value={description}
					/>
				</FieldSpan>
				<FieldSpan span={3}>
					<Checkbox
						data-testid="input-billing-cost-type-tax-exempt"
						isSelected={taxExempt}
						onChange={setTaxExempt}
					>
						Tax Exempt
					</Checkbox>
					<p className="text-caption text-fg-muted mt-1">
						Disbursements of this type default to the exempt tax.
					</p>
				</FieldSpan>
				<FieldSpan span={3}>
					<Checkbox
						data-testid="input-billing-cost-type-active"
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
