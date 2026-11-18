"use client";

import { useSearchParams } from "next/navigation";
import { useState } from "react";
import {
	createSurchargeCalc,
	getSurchargeCalc,
	type SurchargeCalc,
	updateSurchargeCalc,
	useSurchargeCalcs,
} from "@/entities/surcharge-calc";
import {
	auditChanges,
	auditCreated,
	auditSoftDeleted,
	ConfigDialog,
	type FieldIssue,
	rangeError,
	useFieldIssues,
} from "@/features/firm-setup-core";
import { formatMoney } from "@/shared/lib/format";
import { msg } from "@/shared/lib/messages";
import { useSession } from "@/shared/lib/session";
import { useDialogParam } from "@/shared/lib/use-dialog-param";
import {
	CAD,
	Checkbox,
	FieldSpan,
	FormSection,
	NumberField,
	toast,
} from "@/shared/ui";
import { overlappingTier } from "../overlap";

const SLUG = "firm-setup-surcharge-tier";

interface Draft {
	lower: number;
	upper: number;
	setAmount: number;
	percent: number;
	active: boolean;
}

const n = (v: number | undefined) => v ?? Number.NaN;
const opt = (v: number) => (Number.isNaN(v) ? undefined : v);

function draftOf(t: SurchargeCalc | undefined): Draft {
	return {
		lower: n(t?.LowerRange),
		upper: n(t?.UpperRange),
		setAmount: n(t?.SetAmount),
		percent: n(t?.PercentAmount),
		active: t?.ynIsActive ?? true,
	};
}

/** Add or edit a surcharge tier (REQ-FIRM-09). `?dialog=firm-setup-surcharge-tier[&id=<scc>]`. Both roles. */
export function SurchargeTierDialog() {
	const dialog = useDialogParam(SLUG, { clear: ["id"] });
	const id = useSearchParams()?.get("id") ?? undefined;
	if (!dialog.isOpen) return null;
	return (
		<TierForm
			close={dialog.close}
			key={id ?? "new"}
			onOpenChange={dialog.onOpenChange}
			tierId={id}
		/>
	);
}

function TierForm({
	tierId,
	close,
	onOpenChange,
}: {
	tierId: string | undefined;
	close: () => void;
	onOpenChange: (open: boolean) => void;
}) {
	const userId = useSession()?.id ?? "";
	const tiers = useSurchargeCalcs();
	const existing = tierId ? getSurchargeCalc(tierId) : undefined;
	const [draft, setDraft] = useState<Draft>(() => draftOf(existing));
	const [saving, setSaving] = useState(false);
	const issues = useFieldIssues();
	const set = <K extends keyof Draft>(key: K, value: Draft[K]) => {
		setDraft((d) => ({ ...d, [key]: value }));
		issues.clear(key);
		// the amount and the percentage are one choice: editing one clears the other's error
		if (key === "setAmount") issues.clear("percent");
		if (key === "percent") issues.clear("setAmount");
	};

	const submit = () => {
		const found: Record<string, FieldIssue> = {};
		const lowerRef = { field: "input-surcharge-lower", label: "Lower Range" };
		const upperRef = { field: "input-surcharge-upper", label: "Upper Range" };
		const setRef = { field: "input-surcharge-set-amount", label: "Set Amount" };
		const pctRef = {
			field: "input-surcharge-percent",
			label: "Percent Amount (%)",
		};
		if (Number.isNaN(draft.lower)) found.lower = lowerRef;
		else if (draft.lower < 0)
			found.lower = { ...lowerRef, message: rangeError("Lower Range", 5) };
		if (!Number.isNaN(draft.upper) && draft.upper < Math.max(draft.lower, 0))
			found.upper = { ...upperRef, message: rangeError("Upper Range", 5) };
		const hasSet = !Number.isNaN(draft.setAmount);
		const hasPct = !Number.isNaN(draft.percent);
		if (hasSet === hasPct) {
			found.setAmount = { ...setRef, message: msg("MSG_FIRM_E11") };
			found.percent = { ...pctRef, message: msg("MSG_FIRM_E11") };
		} else {
			if (hasSet && draft.setAmount < 0)
				found.setAmount = { ...setRef, message: rangeError("Set Amount", 5) };
			if (hasPct && (draft.percent < 0 || draft.percent > 100))
				found.percent = {
					...pctRef,
					message: rangeError("Percent Amount (%)", 1),
				};
		}
		const range = { LowerRange: draft.lower, UpperRange: opt(draft.upper) };
		if (
			!found.lower &&
			!found.upper &&
			draft.active &&
			overlappingTier(tiers, range, existing?.id)
		)
			found.lower = { ...lowerRef, message: msg("MSG_FIRM_E12") };
		issues.replace(found);
		if (Object.keys(found).length) return;

		setSaving(true);
		const values = {
			LowerRange: draft.lower,
			UpperRange: opt(draft.upper),
			SetAmount: opt(draft.setAmount),
			PercentAmount: opt(draft.percent),
			ynIsActive: draft.active,
		};
		if (existing) {
			updateSurchargeCalc(existing.id, values);
			auditChanges("SurchargeCalc", existing.id, userId, [
				["Lower Range", existing.LowerRange, values.LowerRange],
				["Upper Range", existing.UpperRange, values.UpperRange],
				["Set Amount", existing.SetAmount, values.SetAmount],
				["Percent Amount (%)", existing.PercentAmount, values.PercentAmount],
				["Active", existing.ynIsActive, values.ynIsActive],
			]);
		} else {
			const created = createSurchargeCalc({ ...values, ynDeleted: false });
			auditCreated("SurchargeCalc", created.id, userId);
		}
		toast.success("Tier saved");
		close();
	};

	return (
		<ConfigDialog
			errors={issues.summary}
			isPending={saving}
			onOpenChange={onOpenChange}
			onSubmit={submit}
			remove={
				existing
					? {
							noun: "Tier",
							name: `from ${formatMoney(existing.LowerRange)}`,
							onConfirm: (reason) => {
								updateSurchargeCalc(existing.id, { ynDeleted: true });
								auditSoftDeleted("SurchargeCalc", existing.id, userId, reason);
								toast.success("Tier deleted");
								close();
							},
						}
					: undefined
			}
			size="md"
			slug={SLUG}
			title={existing ? "Edit Surcharge Tier" : "New Surcharge Tier"}
		>
			<FormSection>
				<FieldSpan span={3}>
					<NumberField
						data-testid="input-surcharge-lower"
						formatOptions={CAD}
						{...issues.props("lower")}
						isRequired
						label="Lower Range"
						onChange={(v) => set("lower", v)}
						value={draft.lower}
					/>
				</FieldSpan>
				<FieldSpan span={3}>
					<NumberField
						data-testid="input-surcharge-upper"
						description="Leave empty for no upper limit."
						formatOptions={CAD}
						{...issues.props("upper")}
						label="Upper Range"
						onChange={(v) => set("upper", v)}
						value={draft.upper}
					/>
				</FieldSpan>
				<FieldSpan span={3}>
					<NumberField
						data-testid="input-surcharge-set-amount"
						description="Enter a set amount or a percentage."
						formatOptions={CAD}
						{...issues.props("setAmount")}
						label="Set Amount"
						onChange={(v) => set("setAmount", v)}
						value={draft.setAmount}
					/>
				</FieldSpan>
				<FieldSpan span={3}>
					<NumberField
						data-testid="input-surcharge-percent"
						{...issues.props("percent")}
						label="Percent Amount (%)"
						onChange={(v) => set("percent", v)}
						value={draft.percent}
					/>
				</FieldSpan>
				<FieldSpan span={6}>
					<Checkbox
						data-testid="input-surcharge-active"
						isSelected={draft.active}
						onChange={(v) => set("active", v)}
					>
						Active
					</Checkbox>
				</FieldSpan>
			</FormSection>
		</ConfigDialog>
	);
}
