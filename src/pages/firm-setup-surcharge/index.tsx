"use client";

import { useMemo } from "react";
import {
	type SurchargeCalc,
	updateSurchargeCalc,
	useSurchargeCalcs,
} from "@/entities/surcharge-calc";
import {
	ActiveBadge,
	auditToggled,
	ConfigList,
	type ConfigRow,
} from "@/features/firm-setup-core";
import { formatMoney } from "@/shared/lib/format";
import { msg } from "@/shared/lib/messages";
import { useSession } from "@/shared/lib/session";
import { useDialogParam } from "@/shared/lib/use-dialog-param";
import { type Column, Link, MoneyCell, toast } from "@/shared/ui";
import { overlappingTier } from "./overlap";
import { SurchargeTierDialog } from "./ui/surcharge-tier-dialog";

interface TierRow extends ConfigRow {
	tier: SurchargeCalc;
}

/** Fine ranges and the Victim Fine Surcharge of each (REQ-FIRM-09). Both roles. */
export default function FirmSetupSurchargePage() {
	const userId = useSession()?.id ?? "";
	const tiers = useSurchargeCalcs();
	const dialog = useDialogParam("firm-setup-surcharge-tier", { clear: ["id"] });
	const rows = useMemo<TierRow[]>(
		() =>
			tiers.map((t) => ({
				id: t.id,
				active: t.ynIsActive,
				deleted: t.ynDeleted,
				tier: t,
			})),
		[tiers],
	);

	const columns: Column<TierRow>[] = [
		{
			id: "lower",
			name: "Lower Range",
			isRowHeader: true,
			render: (r) => (
				<Link
					data-testid="firm-setup-surcharge-link-lower"
					onPress={() => dialog.openWith({ id: r.id })}
				>
					{formatMoney(r.tier.LowerRange)}
				</Link>
			),
		},
		{
			id: "upper",
			name: "Upper Range",
			width: 160,
			align: "right",
			render: (r) =>
				r.tier.UpperRange === undefined ? (
					"No limit"
				) : (
					<MoneyCell value={r.tier.UpperRange} />
				),
		},
		{
			id: "set-amount",
			name: "Set Amount",
			width: 160,
			align: "right",
			render: (r) =>
				r.tier.SetAmount === undefined ? null : (
					<MoneyCell value={r.tier.SetAmount} />
				),
		},
		{
			id: "percent",
			name: "Percent",
			width: 128,
			align: "right",
			render: (r) =>
				r.tier.PercentAmount === undefined ? "" : `${r.tier.PercentAmount}%`,
		},
		{
			id: "status",
			name: "Status",
			width: 112,
			render: (r) => <ActiveBadge active={r.active} />,
		},
	];

	return (
		<ConfigList<TierRow>
			columns={columns}
			compare={(a, b) => a.tier.LowerRange - b.tier.LowerRange}
			historyEntity="SurchargeCalc"
			newLabel="New Tier"
			noun="surcharge tiers"
			onNew={() => dialog.open()}
			onOpen={(r) => dialog.openWith({ id: r.id })}
			rows={rows}
			slug="firm-setup-surcharge"
			title="Surcharge"
			toggle={{
				// BR-FIRM-20: turning a tier back on must not overlap an active tier
				block: (r) =>
					!r.active && overlappingTier(tiers, r.tier, r.id)
						? msg("MSG_FIRM_E12")
						: undefined,
				onToggle: (r) => {
					updateSurchargeCalc(r.id, { ynIsActive: !r.active });
					auditToggled("SurchargeCalc", r.id, userId, !r.active);
					toast.success(r.active ? "Tier deactivated" : "Tier activated");
				},
			}}
		>
			<SurchargeTierDialog />
		</ConfigList>
	);
}
