"use client";

import { useSearchParams } from "next/navigation";
import { useMemo, useState } from "react";
import { logAudit } from "@/entities/audit-entry";
import { useCosts } from "@/entities/cost";
import { updateCostType, useCostTypes } from "@/entities/cost-type";
import { BillingCostTypeDialog } from "@/features/billing-cost-type";
import { msg } from "@/shared/lib/messages";
import { useSession } from "@/shared/lib/session";
import { useDialogParam } from "@/shared/lib/use-dialog-param";
import { Badge, ReasonDialog, toast } from "@/shared/ui";
import { CatalogPage, type CatalogRow } from "@/widgets/billing-core";

interface TypeRow extends CatalogRow {
	taxExempt: boolean;
}

/** Cost types of disbursements (REQ-BIL-14, BR-BIL-20). Starts empty (D-BIL-60). */
export default function BillingCostTypesPage() {
	const search = useSearchParams();
	const userId = useSession()?.id ?? "";
	const types = useCostTypes();
	const costs = useCosts();
	const dialog = useDialogParam("billing-cost-type", { clear: ["id"] });
	const [deleting, setDeleting] = useState<{
		id: string;
		from: "row" | "dialog";
	} | null>(null);

	const usedIds = useMemo(
		() => new Set(costs.map((c) => c.fkCostTypeID)),
		[costs],
	);
	const rows: TypeRow[] = types
		.filter((t) => !t.ynDeleted)
		.map((t) => ({
			id: t.id,
			description: t.Description,
			active: t.ynActive,
			used: usedIds.has(t.id),
			taxExempt: t.ynTaxExempt,
		}));

	const toggle = (row: TypeRow) => {
		updateCostType(row.id, { ynActive: !row.active });
		logAudit({
			entity: "CostType",
			recordId: row.id,
			action: row.active ? "Deactivated" : "Reactivated",
			field: "ynActive",
			oldValue: row.active,
			newValue: !row.active,
			userId,
		});
		toast.success(row.active ? "Cost type deactivated" : "Cost type activated");
	};

	const confirmDelete = (reason: string) => {
		if (!deleting) return false;
		if (usedIds.has(deleting.id)) {
			toast.error(msg("MSG_GLOBAL_E24"));
			return false;
		}
		if (deleting.from === "dialog") dialog.close();
		updateCostType(deleting.id, { ynDeleted: true });
		logAudit({
			entity: "CostType",
			recordId: deleting.id,
			action: "Soft-deleted",
			reason,
			userId,
		});
		toast.success("Cost type deleted");
		return undefined;
	};

	const editId = search?.get("id") ?? undefined;

	return (
		<CatalogPage<TypeRow>
			disabledDeleteReason={msg("MSG_GLOBAL_E24")}
			emptyTitle="No cost types yet."
			middleColumn={{
				id: "tax-exempt",
				name: "Tax Exempt",
				width: 128,
				render: (r) => (
					<Badge tone={r.taxExempt ? "open" : "neutral"}>
						{r.taxExempt ? "Yes" : "No"}
					</Badge>
				),
			}}
			newLabel="New Cost Type"
			noun="cost type"
			onDelete={(r) => setDeleting({ id: r.id, from: "row" })}
			onOpen={(id) => (id ? dialog.openWith({ id }) : dialog.open())}
			onToggle={toggle}
			rows={rows}
			slug="billing-cost-types"
			title="Cost Types"
		>
			<BillingCostTypeDialog
				isUsed={editId ? usedIds.has(editId) : false}
				onRequestDelete={(id) => setDeleting({ id, from: "dialog" })}
				typeId={editId}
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
						? "billing-cost-type-delete"
						: "billing-cost-types-delete"
				}
				title={`Delete Cost Type: ${types.find((t) => t.id === deleting?.id)?.Description ?? ""}`}
				tone="danger"
			/>
		</CatalogPage>
	);
}
