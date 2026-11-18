"use client";

import { useSearchParams } from "next/navigation";
import { logAudit } from "@/entities/audit-entry";
import { removeAutoBilling, useAutoBillings } from "@/entities/auto-billing";
import {
	type AutoBillingAction,
	useAutoBillingActions,
} from "@/entities/auto-billing-action";
import { useBillableItems } from "@/entities/billable-item";
import { BillingAutoBillingRowDialog } from "@/features/billing-auto-billing-row";
import { useSession } from "@/shared/lib/session";
import { useDialogParam } from "@/shared/lib/use-dialog-param";
import {
	type Column,
	DataTable,
	MoneyCell,
	NoAccess,
	PageBody,
	PageHeader,
	toast,
} from "@/shared/ui";

interface AutoRow {
	action: AutoBillingAction;
	autoBillingId?: string;
	item?: string;
	flatRate?: number;
}

const columns: Column<AutoRow>[] = [
	{
		id: "appearance-fee",
		name: "Appearance Fee",
		isRowHeader: true,
		render: (r) => r.action.Description,
	},
	{
		id: "billable-item",
		name: "Billable Item",
		render: (r) =>
			r.item ?? <span className="text-fg-muted">Not assigned</span>,
	},
	{
		id: "flat-rate",
		name: "Flat Rate",
		width: 128,
		align: "right",
		render: (r) => <MoneyCell value={r.flatRate} />,
	},
];

/** Which BillableItem each appearance fee bills (REQ-BIL-15, ROLE-ADMIN). */
export default function BillingAutoBillingPage() {
	const session = useSession();
	const search = useSearchParams();
	const actions = useAutoBillingActions();
	const autoBillings = useAutoBillings();
	const items = useBillableItems();
	const dialog = useDialogParam("billing-auto-billing-row", {
		clear: ["action"],
	});

	if (session?.role !== "ROLE-ADMIN")
		return (
			<PageBody data-testid="page-billing-auto-billing">
				<PageHeader className="pt-0" title="Auto-Billing" />
				<NoAccess backHref="/billing" backLabel="Back to Billing" />
			</PageBody>
		);

	const rows: AutoRow[] = actions.map((action) => {
		const ab = autoBillings.find((a) => a.fkAutoBillingActionID === action.id);
		const item = ab
			? items.find((i) => i.id === ab.fkBillableItemID)
			: undefined;
		return {
			action,
			autoBillingId: ab?.id,
			item: item?.Description,
			flatRate: item?.FlatRate,
		};
	});

	return (
		<PageBody data-testid="page-billing-auto-billing">
			<PageHeader
				breadcrumbs={[
					{ label: "Billing", href: "/billing" },
					{ label: "Auto-Billing" },
				]}
				className="pt-0"
				description="Each court appearance fee bills the billable item assigned here when it is confirmed on a case."
				title="Auto-Billing"
			/>
			<DataTable
				aria-label="Auto-Billing"
				columns={columns}
				data-testid="tbl-billing-auto-billing"
				getRowId={(r) => r.action.id}
				onRowAction={(r) => dialog.openWith({ action: r.action.id })}
				rowActions={[
					{
						id: "assign",
						label: "Assign",
						onAction: (r) => dialog.openWith({ action: r.action.id }),
					},
					{
						id: "remove",
						label: "Remove",
						danger: true,
						isDisabled: (r) => !r.autoBillingId,
						disabledReason: () => "No billable item is assigned.",
						onAction: (r) => {
							if (!r.autoBillingId) return;
							removeAutoBilling(r.autoBillingId);
							logAudit({
								entity: "AutoBilling",
								recordId: r.autoBillingId,
								action: "Deleted",
								userId: session.id,
							});
							toast.success("Billable item removed");
						},
					},
				]}
				rowDataAttrs={(r) => ({
					"data-row": "auto-billing",
					"data-action-code": r.action.SystemCode,
				})}
				rows={rows}
			/>
			<BillingAutoBillingRowDialog
				actionId={search?.get("action") ?? undefined}
			/>
		</PageBody>
	);
}
