"use client";

import { Plus } from "lucide-react";
import { useState } from "react";
import {
	type AdditionalDisclosureItem,
	createAdditionalDisclosureItem,
	updateAdditionalDisclosureItem,
	useAdditionalDisclosureItems,
} from "@/entities/additional-disclosure-item";
import { localDate } from "@/shared/lib/format";
import { msg } from "@/shared/lib/messages";
import { useSession } from "@/shared/lib/session";
import {
	Badge,
	Button,
	Checkbox,
	type Column,
	DataTable,
	EmptyState,
	type FieldErrorRef,
	FieldSpan,
	FormDialog,
	FormSection,
	ReasonDialog,
	TextField,
	toast,
} from "@/shared/ui";

const SLUG = "disclosure-missing-items";

const columns: Column<AdditionalDisclosureItem>[] = [
	{
		id: "short-form",
		name: "Short Form",
		isRowHeader: true,
		wrap: true,
		render: (i) => i.ShortForm ?? "",
	},
	{
		id: "full-text",
		name: "Full text",
		wrap: true,
		render: (i) => i.Description,
	},
	{
		id: "status",
		name: "Status",
		width: 112,
		render: (i) => (
			<Badge tone={i.ynActive ? "open" : "closed"}>
				{i.ynActive ? "Active" : "Inactive"}
			</Badge>
		),
	},
	{
		id: "used",
		name: "Used",
		width: 80,
		render: (i) => (i.ynUsed ? "Yes" : "No"),
	},
];

/** SCR-DISC-06: add, edit, deactivate and delete the catalogue of missing items (REQ-DISC-16). */
export function MissingItemsDialog({
	isOpen,
	onOpenChange,
}: {
	isOpen: boolean;
	onOpenChange: (open: boolean) => void;
}) {
	const session = useSession();
	const all = useAdditionalDisclosureItems();
	const items = all.filter((i) => !i.ynDeleted);
	const [selectedId, setSelectedId] = useState<string | null>(null);
	const [shortForm, setShortForm] = useState("");
	const [description, setDescription] = useState("");
	const [active, setActive] = useState(true);
	const [submitted, setSubmitted] = useState(false);
	const [deleting, setDeleting] = useState(false);

	const selected = items.find((i) => i.id === selectedId);

	const pick = (i: AdditionalDisclosureItem | undefined) => {
		setSelectedId(i?.id ?? null);
		setShortForm(i?.ShortForm ?? "");
		setDescription(i?.Description ?? "");
		setActive(i?.ynActive ?? true);
		setSubmitted(false);
	};

	const missing = submitted && !description.trim();
	const errors: FieldErrorRef[] = missing
		? [
				{
					field: `input-${SLUG.replace("missing-", "")}-description`,
					label: "Full text to be added to the Request",
				},
			]
		: [];

	const save = () => {
		setSubmitted(true);
		if (!description.trim()) return;
		const body = {
			ShortForm: shortForm.trim() || undefined,
			Description: description.trim(),
			ynActive: active,
		};
		if (selected) updateAdditionalDisclosureItem(selected.id, body);
		else {
			const created = createAdditionalDisclosureItem({
				...body,
				ynUsed: false,
				ynDeleted: false,
			});
			setSelectedId(created.id);
		}
		setSubmitted(false);
		toast.success("Item saved");
	};

	const toggle = () => {
		if (!selected) return;
		updateAdditionalDisclosureItem(selected.id, {
			ynActive: !selected.ynActive,
		});
		setActive(!selected.ynActive);
		toast.success(selected.ynActive ? "Item deactivated" : "Item activated");
	};

	return (
		<>
			<FormDialog
				deleteDisabledReason={msg("MSG_GLOBAL_E24")}
				errors={errors}
				extraActions={
					selected ? (
						<Button
							data-testid={`${SLUG}-btn-toggle`}
							onPress={toggle}
							variant="secondary"
						>
							{selected.ynActive ? "Deactivate" : "Activate"}
						</Button>
					) : null
				}
				isDeleteDisabled={selected?.ynUsed}
				isOpen={isOpen}
				onDelete={selected ? () => setDeleting(true) : undefined}
				onOpenChange={onOpenChange}
				onSubmit={save}
				size="lg"
				slug={SLUG}
				title="Missing Items"
			>
				<div className="mb-6 flex flex-col gap-3">
					<div className="flex items-center justify-between">
						<h3 className="text-body text-fg font-semibold">Items</h3>
						<Button
							data-testid={`${SLUG}-btn-new`}
							onPress={() => pick(undefined)}
							variant="secondary"
						>
							<Plus
								aria-hidden="true"
								className="-ml-1 size-4"
								strokeWidth={2}
							/>
							New item
						</Button>
					</div>
					<DataTable
						aria-label="Items"
						columns={columns}
						data-testid="tbl-disclosure-items"
						dependencies={[selectedId]}
						empty={<EmptyState title="No missing items yet." />}
						getRowId={(i) => i.id}
						onRowAction={pick}
						rowDataAttrs={(i) => ({
							"data-row": "disclosure-item",
							"data-item-id": i.id,
						})}
						rows={items}
					/>
				</div>
				<FormSection title={selected ? "Item" : "New item"}>
					<FieldSpan span={6}>
						<TextField
							data-testid="input-disclosure-items-short-form"
							label="Short Form (As it appears in the List)"
							onChange={setShortForm}
							value={shortForm}
						/>
					</FieldSpan>
					<FieldSpan span={6}>
						<TextField
							data-testid="input-disclosure-items-description"
							error={missing ? `${msg("MSG_GLOBAL_E13")} Full text` : undefined}
							isRequired
							label="Full text to be added to the Request"
							multiline
							onChange={setDescription}
							rows={4}
							value={description}
						/>
					</FieldSpan>
					<FieldSpan span={6}>
						<Checkbox
							data-testid="input-disclosure-items-active"
							isSelected={active}
							onChange={setActive}
						>
							Active
						</Checkbox>
					</FieldSpan>
				</FormSection>
			</FormDialog>
			<ReasonDialog
				confirmLabel="Delete"
				isOpen={deleting}
				onConfirm={(reason) => {
					if (!selected || !session) return false;
					updateAdditionalDisclosureItem(selected.id, {
						ynDeleted: true,
						DeleteReason: reason,
						fkDeletedByUserID: session.id,
						DateDeleted: localDate(),
					});
					toast.success("Item deleted");
					pick(undefined);
					return undefined;
				}}
				onOpenChange={setDeleting}
				slug="disclosure-item-delete"
				title={`Delete item: ${selected?.ShortForm || selected?.Description.slice(0, 40) || ""}`}
				tone="danger"
			/>
		</>
	);
}
