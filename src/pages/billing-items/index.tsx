"use client";

import { useSearchParams } from "next/navigation";
import { useMemo, useState } from "react";
import { logAudit } from "@/entities/audit-entry";
import { useAutoBillings } from "@/entities/auto-billing";
import { updateBillableItem, useBillableItems } from "@/entities/billable-item";
import { useCaseTaskDescriptions } from "@/entities/case-task-description";
import { updateRateType, useRateTypes } from "@/entities/rate-type";
import { useTicketBillables } from "@/entities/ticket-billable";
import { BillingItemDialog } from "@/features/billing-item";
import { msg } from "@/shared/lib/messages";
import { useSession } from "@/shared/lib/session";
import { useDialogParam } from "@/shared/lib/use-dialog-param";
import {
	Button,
	DataField,
	type FieldErrorRef,
	FieldSpan,
	FormDialog,
	FormSection,
	MoneyCell,
	ReasonDialog,
	TextField,
	toast,
} from "@/shared/ui";
import { CatalogPage, type CatalogRow } from "@/widgets/billing-core";

interface ItemRow extends CatalogRow {
	flatRate: number;
}

/** Billable items and the Rate Type label (REQ-BIL-14, BR-BIL-20). */
export default function BillingItemsPage() {
	const search = useSearchParams();
	const isAdmin = useSession()?.role === "ROLE-ADMIN";
	const userId = useSession()?.id ?? "";
	const items = useBillableItems();
	const lines = useTicketBillables();
	const descriptions = useCaseTaskDescriptions();
	const autoBillings = useAutoBillings();
	const rateTypes = useRateTypes();
	const dialog = useDialogParam("billing-item", { clear: ["id"] });

	const [deleting, setDeleting] = useState<{
		id: string;
		from: "row" | "dialog";
	} | null>(null);
	const [editingRateType, setEditingRateType] = useState(false);

	const usedIds = useMemo(() => {
		const ids = new Set<string>();
		for (const l of lines) ids.add(l.fkBillableItemID);
		for (const d of descriptions)
			if (d.fkBillableDescriptionID) ids.add(d.fkBillableDescriptionID);
		for (const a of autoBillings) ids.add(a.fkBillableItemID);
		return ids;
	}, [lines, descriptions, autoBillings]);

	const rows: ItemRow[] = items
		.filter((i) => !i.ynDeleted)
		.map((i) => ({
			id: i.id,
			description: i.Description,
			active: i.ynActive,
			used: usedIds.has(i.id),
			flatRate: i.FlatRate,
		}));

	const toggle = (row: ItemRow) => {
		updateBillableItem(row.id, { ynActive: !row.active });
		logAudit({
			entity: "BillableItem",
			recordId: row.id,
			action: row.active ? "Deactivated" : "Reactivated",
			field: "ynActive",
			oldValue: row.active,
			newValue: !row.active,
			userId,
		});
		toast.success(
			row.active ? "Billable item deactivated" : "Billable item activated",
		);
	};

	const confirmDelete = (reason: string) => {
		if (!deleting) return false;
		if (usedIds.has(deleting.id)) {
			toast.error(msg("MSG_GLOBAL_E24"));
			return false;
		}
		if (deleting.from === "dialog") dialog.close();
		updateBillableItem(deleting.id, { ynDeleted: true });
		logAudit({
			entity: "BillableItem",
			recordId: deleting.id,
			action: "Soft-deleted",
			reason,
			userId,
		});
		toast.success("Billable item deleted");
		return undefined;
	};

	const rateType = rateTypes[0];
	const editId = search?.get("id") ?? undefined;

	return (
		<CatalogPage<ItemRow>
			disabledDeleteReason={msg("MSG_GLOBAL_E24")}
			emptyTitle="No billable items yet."
			headerExtra={
				rateType ? (
					<div className="flex items-center gap-3">
						<dl>
							<DataField label="Rate Type">{rateType.RateType}</DataField>
						</dl>
						{isAdmin ? (
							<Button
								data-testid="billing-items-btn-edit-rate-type"
								onPress={() => setEditingRateType(true)}
								size="sm"
								variant="ghost"
							>
								Edit
							</Button>
						) : null}
					</div>
				) : null
			}
			middleColumn={{
				id: "flat-rate",
				name: "Flat Rate",
				width: 128,
				align: "right",
				render: (r) => <MoneyCell value={r.flatRate} />,
			}}
			newLabel="New Billable Item"
			noun="item"
			onDelete={(r) => setDeleting({ id: r.id, from: "row" })}
			onOpen={(id) => (id ? dialog.openWith({ id }) : dialog.open())}
			onToggle={toggle}
			rows={rows}
			slug="billing-items"
			title="Billable Items"
		>
			<BillingItemDialog
				isUsed={editId ? usedIds.has(editId) : false}
				itemId={editId}
				onRequestDelete={(id) => setDeleting({ id, from: "dialog" })}
			/>
			<ReasonDialog
				confirmLabel="Delete"
				isOpen={deleting !== null}
				onConfirm={confirmDelete}
				onOpenChange={(open) => {
					if (!open) setDeleting(null);
				}}
				slug={
					deleting?.from === "dialog"
						? "billing-item-delete"
						: "billing-items-delete"
				}
				title={`Delete Billable Item: ${items.find((i) => i.id === deleting?.id)?.Description ?? ""}`}
				tone="danger"
			/>
			{rateType ? (
				<RateTypeDialog
					current={rateType.RateType}
					id={rateType.id}
					isOpen={editingRateType}
					onClose={() => setEditingRateType(false)}
					userId={userId}
				/>
			) : null}
		</CatalogPage>
	);
}

/** Label of the one RateType (rbac: ROLE-ADMIN only, so the button is hidden for ROLE-STAFF). */
function RateTypeDialog({
	id,
	current,
	isOpen,
	onClose,
	userId,
}: {
	id: string;
	current: string;
	isOpen: boolean;
	onClose: () => void;
	userId: string;
}) {
	const [value, setValue] = useState(current);
	const [errors, setErrors] = useState<FieldErrorRef[]>([]);
	const field = "input-billing-rate-type-rate-type";
	return (
		<FormDialog
			errors={errors}
			isOpen={isOpen}
			onOpenChange={(open) => {
				if (open) return;
				setErrors([]);
				setValue(current);
				onClose();
			}}
			onSubmit={() => {
				if (value.trim() === "") {
					setErrors([{ field, label: "Rate Type" }]);
					return;
				}
				updateRateType(id, { RateType: value.trim() });
				logAudit({
					entity: "RateType",
					recordId: id,
					action: "Updated",
					field: "RateType",
					oldValue: current,
					newValue: value.trim(),
					userId,
				});
				toast.success("Rate type saved");
				onClose();
			}}
			size="md"
			slug="billing-rate-type"
			title="Edit Rate Type"
		>
			<FormSection title="Rate type">
				<FieldSpan span={6}>
					<TextField
						data-testid={field}
						isInvalid={errors.length > 0}
						isRequired
						label="Rate Type"
						onChange={setValue}
						value={value}
					/>
				</FieldSpan>
			</FormSection>
		</FormDialog>
	);
}
