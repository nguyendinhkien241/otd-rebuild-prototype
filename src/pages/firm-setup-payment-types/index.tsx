"use client";

import { useMemo } from "react";
import {
	type BankType,
	BankTypeSystemCodeLabels,
	useBankTypes,
} from "@/entities/bank-type";
import {
	type PaymentType,
	PaymentTypeSystemCodeLabels,
	updatePaymentType,
	usePaymentTypes,
} from "@/entities/payment-type";
import {
	ActiveBadge,
	AdminOnly,
	auditToggled,
	ConfigList,
	type ConfigRow,
	plainLabel,
} from "@/features/firm-setup-core";
import { msg } from "@/shared/lib/messages";
import { useSession } from "@/shared/lib/session";
import { useDialogParam } from "@/shared/lib/use-dialog-param";
import { type Column, DataTable, Link, toast } from "@/shared/ui";
import { PaymentTypeDialog } from "./ui/payment-type-dialog";

interface TypeRow extends ConfigRow {
	type: PaymentType;
}

/** Payment types (labels, refund flag) and the two account types (REQ-FIRM-06). */
export default function FirmSetupPaymentTypesPage() {
	return (
		<AdminOnly>
			<PaymentTypesList />
		</AdminOnly>
	);
}

function PaymentTypesList() {
	const userId = useSession()?.id ?? "";
	const types = usePaymentTypes();
	const bankTypes = useBankTypes();
	const history = useDialogParam("firm-setup-history", {
		clear: ["entity", "record"],
	});
	const dialog = useDialogParam("firm-setup-payment-type", {
		clear: ["id", "type"],
	});
	const rows = useMemo<TypeRow[]>(
		() =>
			types.map((t) => ({
				id: t.id,
				active: t.ynIsActive,
				deleted: t.ynDeleted,
				type: t,
			})),
		[types],
	);

	const columns: Column<TypeRow>[] = [
		{
			id: "description",
			name: "Description",
			isRowHeader: true,
			render: (r) => (
				<Link
					className="block truncate"
					data-testid="firm-setup-payment-types-link-name"
					onPress={() => dialog.openWith({ id: r.id })}
				>
					{r.type.Description}
				</Link>
			),
		},
		{
			id: "refund",
			name: "Refund",
			width: 96,
			render: (r) => (r.type.ynRefund ? "Yes" : "No"),
		},
		{
			id: "code",
			name: "System Code",
			width: 176,
			render: (r) =>
				r.type.SystemCode
					? plainLabel(PaymentTypeSystemCodeLabels[r.type.SystemCode])
					: "",
		},
		{
			id: "status",
			name: "Status",
			width: 112,
			render: (r) => <ActiveBadge active={r.active} />,
		},
	];

	const openBankType = (b: BankType) =>
		dialog.openWith({ type: "bank-type", id: b.id });

	const bankColumns: Column<BankType>[] = [
		{
			id: "label",
			name: "Account Type",
			isRowHeader: true,
			render: (b) => (
				<Link
					data-testid="firm-setup-bank-types-link-name"
					onPress={() => openBankType(b)}
				>
					{b.BankType}
				</Link>
			),
		},
		{
			id: "code",
			name: "System Code",
			width: 176,
			render: (b) => BankTypeSystemCodeLabels[b.SystemCode],
		},
	];

	return (
		<ConfigList<TypeRow>
			below={
				<section className="mt-10 shrink-0">
					<h2 className="text-body text-fg mb-3 font-semibold">
						Account Types
					</h2>
					<DataTable
						aria-label="Account Types"
						columns={bankColumns}
						data-testid="tbl-firm-setup-bank-types"
						getRowId={(b) => b.id}
						onRowAction={openBankType}
						rowActions={[
							{
								id: "edit",
								label: "Edit",
								onAction: openBankType,
							},
							{
								id: "history",
								label: "History",
								onAction: (b) =>
									history.openWith({ entity: "BankType", record: b.id }),
							},
						]}
						rowDataAttrs={(b) => ({ "data-row": "bank-type", "data-id": b.id })}
						rows={bankTypes}
					/>
				</section>
			}
			columns={columns}
			compare={(a, b) => a.type.Description.localeCompare(b.type.Description)}
			fill={false}
			historyEntity="PaymentType"
			newLabel="New Payment Type"
			noun="payment types"
			onNew={() => dialog.open()}
			onOpen={(r) => dialog.openWith({ id: r.id })}
			rows={rows}
			searchPlaceholder="Description"
			searchText={(r) => r.type.Description}
			slug="firm-setup-payment-types"
			title="Payment Types"
			toggle={{
				// a system type keeps its state (BR-FIRM-04): no item at all
				hidden: (r) => Boolean(r.type.SystemCode),
				block: () => undefined,
				onToggle: (r) => {
					if (r.type.SystemCode) {
						toast.error(msg("MSG_GLOBAL_E28"));
						return;
					}
					updatePaymentType(r.id, { ynIsActive: !r.active });
					auditToggled("PaymentType", r.id, userId, !r.active);
					toast.success(
						r.active ? "Payment type deactivated" : "Payment type activated",
					);
				},
			}}
		>
			<PaymentTypeDialog />
		</ConfigList>
	);
}
