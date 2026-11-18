"use client";

import { useMemo } from "react";
import {
	type TaxRate,
	TaxRateSystemCodeLabels,
	updateTaxRate,
	useTaxRates,
} from "@/entities/tax-rate";
import {
	ActiveBadge,
	AdminOnly,
	auditToggled,
	ConfigList,
	type ConfigRow,
	lifecycleBlock,
} from "@/features/firm-setup-core";
import { useSession } from "@/shared/lib/session";
import { useDialogParam } from "@/shared/lib/use-dialog-param";
import { type Column, DateCell, Link, toast } from "@/shared/ui";
import { TaxRateDialog } from "./ui/tax-rate-dialog";

interface TaxRow extends ConfigRow {
	tax: TaxRate;
}

/** Tax rates with their effective dates (REQ-FIRM-04). */
export default function FirmSetupTaxRatesPage() {
	return (
		<AdminOnly>
			<TaxRatesList />
		</AdminOnly>
	);
}

function TaxRatesList() {
	const userId = useSession()?.id ?? "";
	const taxes = useTaxRates();
	const dialog = useDialogParam("firm-setup-tax-rate", { clear: ["id"] });
	const rows = useMemo<TaxRow[]>(
		() =>
			taxes.map((t) => ({
				id: t.id,
				active: t.ynIsActive,
				deleted: t.ynDeleted,
				tax: t,
			})),
		[taxes],
	);

	const columns: Column<TaxRow>[] = [
		{
			id: "name",
			name: "Tax Rate Name",
			isRowHeader: true,
			render: (r) => (
				<Link
					className="block truncate"
					data-testid="firm-setup-tax-rates-link-name"
					onPress={() => dialog.openWith({ id: r.id })}
				>
					{r.tax.TaxRateName}
				</Link>
			),
		},
		{
			id: "rate",
			name: "Tax Rate",
			width: 112,
			align: "right",
			render: (r) => `${r.tax.TaxRate}%`,
		},
		{
			id: "effective",
			name: "Effective",
			width: 136,
			// the two system rows are effective "since ever" (1900-01-01)
			render: (r) =>
				r.tax.DateEffective <= "1900-01-01" ? (
					"Always"
				) : (
					<DateCell value={r.tax.DateEffective} />
				),
		},
		{
			id: "code",
			name: "Code",
			width: 112,
			render: (r) =>
				r.tax.SystemCode ? TaxRateSystemCodeLabels[r.tax.SystemCode] : "",
		},
		{
			id: "status",
			name: "Status",
			width: 112,
			render: (r) => <ActiveBadge active={r.active} />,
		},
	];

	return (
		<ConfigList<TaxRow>
			columns={columns}
			compare={(a, b) => b.tax.DateEffective.localeCompare(a.tax.DateEffective)}
			historyEntity="TaxRate"
			newLabel="New Tax Rate"
			noun="tax rates"
			onNew={() => dialog.open()}
			onOpen={(r) => dialog.openWith({ id: r.id })}
			rows={rows}
			searchPlaceholder="Tax rate name"
			searchText={(r) => r.tax.TaxRateName}
			slug="firm-setup-tax-rates"
			title="Tax Rates"
			toggle={{
				block: (r) =>
					r.active ? lifecycleBlock("TaxRate", r.tax).deactivate : undefined,
				onToggle: (r) => {
					updateTaxRate(r.id, { ynIsActive: !r.active });
					auditToggled("TaxRate", r.id, userId, !r.active);
					toast.success(
						r.active ? "Tax rate deactivated" : "Tax rate activated",
					);
				},
			}}
		>
			<TaxRateDialog />
		</ConfigList>
	);
}
