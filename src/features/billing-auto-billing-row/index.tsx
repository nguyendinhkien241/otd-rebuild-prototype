"use client";

import { useState } from "react";
import { logAudit } from "@/entities/audit-entry";
import {
	createAutoBilling,
	removeAutoBilling,
	updateAutoBilling,
	useAutoBillings,
} from "@/entities/auto-billing";
import { useAutoBillingActions } from "@/entities/auto-billing-action";
import { useBillableItems } from "@/entities/billable-item";
import { useSession } from "@/shared/lib/session";
import { useDialogParam } from "@/shared/lib/use-dialog-param";
import {
	ComboBox,
	FieldSpan,
	FormDialog,
	FormSection,
	type Key,
	ReadOnlyField,
	toast,
} from "@/shared/ui";

export interface BillingAutoBillingRowDialogProps {
	/** `?action=<id>`: the appearance fee to configure; missing or unknown closes the dialog. */
	actionId?: string;
}

const NONE = "none";

/** Assign or clear the BillableItem of an appearance fee (REQ-BIL-15). Opens with `?dialog=billing-auto-billing-row&action=<id>`. */
export function BillingAutoBillingRowDialog(
	props: BillingAutoBillingRowDialogProps,
) {
	const dialog = useDialogParam("billing-auto-billing-row", {
		clear: ["action"],
	});
	if (!dialog.isOpen) return null;
	return (
		<RowDialogBody
			{...props}
			key={props.actionId ?? "none"}
			onClose={dialog.close}
			onOpenChange={dialog.onOpenChange}
		/>
	);
}

function RowDialogBody({
	actionId,
	onClose,
	onOpenChange,
}: BillingAutoBillingRowDialogProps & {
	onClose: () => void;
	onOpenChange: (open: boolean) => void;
}) {
	const userId = useSession()?.id ?? "";
	const actions = useAutoBillingActions();
	const autoBillings = useAutoBillings();
	const items = useBillableItems();

	// Missing or unknown `action`: the first appearance fee (as other dialogs default a missing record param).
	const action = actions.find((a) => a.id === actionId) ?? actions[0];
	const existing = autoBillings.find(
		(a) => a.fkAutoBillingActionID === action?.id,
	);
	const [item, setItem] = useState<Key | null>(
		existing?.fkBillableItemID ?? NONE,
	);

	if (!action) return null;

	// A deactivated item that is already assigned stays in the list and is kept on save; no other one can be chosen (BR-BIL-18).
	const options = [
		{ id: NONE, label: "None" },
		...items
			.filter(
				(i) =>
					!i.ynDeleted && (i.ynActive || i.id === existing?.fkBillableItemID),
			)
			.map((i) => ({ id: i.id, label: i.Description })),
	];

	const submit = () => {
		if (item === NONE || item === null) {
			if (existing) {
				removeAutoBilling(existing.id);
				logAudit({
					entity: "AutoBilling",
					recordId: existing.id,
					action: "Deleted",
					field: "fkBillableItemID",
					oldValue: existing.fkBillableItemID,
					userId,
				});
			}
		} else if (existing) {
			if (existing.fkBillableItemID !== item) {
				updateAutoBilling(existing.id, { fkBillableItemID: String(item) });
				logAudit({
					entity: "AutoBilling",
					recordId: existing.id,
					action: "Updated",
					field: "fkBillableItemID",
					oldValue: existing.fkBillableItemID,
					newValue: String(item),
					userId,
				});
			}
		} else {
			const created = createAutoBilling({
				fkAutoBillingActionID: action.id,
				fkBillableItemID: String(item),
			});
			logAudit({
				entity: "AutoBilling",
				recordId: created.id,
				action: "Created",
				userId,
			});
		}
		toast.success("Auto-billing saved");
		onClose();
	};

	return (
		<FormDialog
			isOpen
			onOpenChange={onOpenChange}
			onSubmit={submit}
			requiredNote={false}
			size="md"
			slug="billing-auto-billing-row"
			title={`Assign Billable Item: ${action.Description}`}
		>
			<FormSection title="Appearance fee">
				<FieldSpan span={6}>
					<ReadOnlyField label="Appearance Fee">
						{action.Description}
					</ReadOnlyField>
				</FieldSpan>
				<FieldSpan span={6}>
					<ComboBox
						data-testid="input-billing-auto-billing-row-item"
						label="Billable Item"
						onSelectionChange={setItem}
						options={options}
						selectedKey={item}
					/>
				</FieldSpan>
			</FormSection>
		</FormDialog>
	);
}
