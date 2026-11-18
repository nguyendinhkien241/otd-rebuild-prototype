"use client";

import { parseDate } from "@internationalized/date";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import {
	createTaxRate,
	getTaxRate,
	type TaxRate,
	TaxRateSystemCodeLabels,
	updateTaxRate,
	useTaxRates,
} from "@/entities/tax-rate";
import {
	auditChanges,
	auditCreated,
	auditSoftDeleted,
	ConfigDialog,
	type FieldIssue,
	lifecycleBlock,
	rangeError,
	useFieldIssues,
} from "@/features/firm-setup-core";
import { msg } from "@/shared/lib/messages";
import { useSession } from "@/shared/lib/session";
import { useDialogParam } from "@/shared/lib/use-dialog-param";
import {
	Checkbox,
	DatePicker,
	type DateValue,
	FieldSpan,
	FormSection,
	NumberField,
	ReadOnlyField,
	TextField,
	toast,
} from "@/shared/ui";

const SLUG = "firm-setup-tax-rate";

interface Draft {
	name: string;
	rate: number;
	date: DateValue | null;
	active: boolean;
}

function draftOf(t: TaxRate | undefined): Draft {
	return {
		name: t?.TaxRateName ?? "",
		rate: t?.TaxRate ?? Number.NaN,
		date: t ? parseDate(t.DateEffective) : null,
		active: t?.ynIsActive ?? true,
	};
}

/** Add or edit a tax rate (REQ-FIRM-04). `?dialog=firm-setup-tax-rate[&id=<tax>]`. */
export function TaxRateDialog() {
	const dialog = useDialogParam(SLUG, { clear: ["id"] });
	const id = useSearchParams()?.get("id") ?? undefined;
	if (!dialog.isOpen) return null;
	return (
		<TaxRateForm
			close={dialog.close}
			key={id ?? "new"}
			onOpenChange={dialog.onOpenChange}
			taxId={id}
		/>
	);
}

function TaxRateForm({
	taxId,
	close,
	onOpenChange,
}: {
	taxId: string | undefined;
	close: () => void;
	onOpenChange: (open: boolean) => void;
}) {
	const userId = useSession()?.id ?? "";
	useTaxRates();
	const existing = taxId ? getTaxRate(taxId) : undefined;
	const [draft, setDraft] = useState<Draft>(() => draftOf(existing));
	const [saving, setSaving] = useState(false);
	const issues = useFieldIssues();
	const set = <K extends keyof Draft>(key: K, value: Draft[K]) => {
		setDraft((d) => ({ ...d, [key]: value }));
		issues.clear(key);
	};
	const block = existing ? lifecycleBlock("TaxRate", existing) : {};
	// BR-FIRM-04: a system row (Exempt, Mixed) keeps its rate and date; BR-FIRM-09: so does a used row
	const fixed = Boolean(block.locked || existing?.SystemCode);
	const fixedReason = existing?.SystemCode
		? msg("MSG_GLOBAL_E28")
		: msg("MSG_FIRM_E06");

	const submit = () => {
		const found: Record<string, FieldIssue> = {};
		if (!draft.name.trim())
			found.name = { field: "input-tax-rate-name", label: "Tax Rate Name" };
		if (Number.isNaN(draft.rate))
			found.rate = { field: "input-tax-rate-rate", label: "Tax Rate (%)" };
		else if (draft.rate < 0 || draft.rate > 100)
			found.rate = {
				field: "input-tax-rate-rate",
				label: "Tax Rate (%)",
				message: rangeError("Tax Rate (%)", 1),
			};
		if (!draft.date)
			found.date = {
				field: "input-tax-rate-date-effective",
				label: "Date Effective",
			};
		issues.replace(found);
		if (Object.keys(found).length || !draft.date) return;

		setSaving(true);
		const values = {
			TaxRateName: draft.name.trim(),
			TaxRate: draft.rate,
			DateEffective: draft.date.toString(),
			ynIsActive: draft.active,
		};
		if (existing) {
			updateTaxRate(existing.id, values);
			auditChanges("TaxRate", existing.id, userId, [
				["Tax Rate Name", existing.TaxRateName, values.TaxRateName],
				["Tax Rate (%)", existing.TaxRate, values.TaxRate],
				["Date Effective", existing.DateEffective, values.DateEffective],
				["Active", existing.ynIsActive, values.ynIsActive],
			]);
		} else {
			const created = createTaxRate({ ...values, ynDeleted: false });
			auditCreated("TaxRate", created.id, userId);
		}
		toast.success("Tax rate saved");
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
							noun: "Tax Rate",
							name: existing.TaxRateName,
							blocked: block.delete,
							onConfirm: (reason) => {
								updateTaxRate(existing.id, { ynDeleted: true });
								auditSoftDeleted("TaxRate", existing.id, userId, reason);
								toast.success("Tax rate deleted");
								close();
							},
						}
					: undefined
			}
			size="md"
			slug={SLUG}
			title={
				existing ? `Edit Tax Rate: ${existing.TaxRateName}` : "New Tax Rate"
			}
		>
			<FormSection>
				<FieldSpan span={6}>
					<TextField
						data-testid="input-tax-rate-name"
						{...issues.props("name")}
						isRequired
						label="Tax Rate Name"
						onChange={(v) => set("name", v)}
						value={draft.name}
					/>
				</FieldSpan>
				<FieldSpan span={3}>
					<NumberField
						data-testid="input-tax-rate-rate"
						description={fixed ? fixedReason : undefined}
						{...issues.props("rate")}
						isDisabled={fixed}
						isRequired
						label="Tax Rate (%)"
						onChange={(v) => set("rate", v)}
						value={draft.rate}
					/>
				</FieldSpan>
				<FieldSpan span={3}>
					<DatePicker
						data-testid="input-tax-rate-date-effective"
						description={fixed ? fixedReason : undefined}
						{...issues.props("date")}
						isDisabled={fixed}
						isRequired
						label="Date Effective"
						onChange={(v) => set("date", v)}
						value={draft.date}
					/>
				</FieldSpan>
				{existing?.SystemCode ? (
					<FieldSpan span={3}>
						<ReadOnlyField label="System Code">
							{TaxRateSystemCodeLabels[existing.SystemCode]}
						</ReadOnlyField>
					</FieldSpan>
				) : null}
				<FieldSpan span={6}>
					<Checkbox
						data-testid="input-tax-rate-active"
						isDisabled={Boolean(block.deactivate)}
						isSelected={draft.active}
						onChange={(v) => set("active", v)}
					>
						Active
					</Checkbox>
					{block.deactivate ? (
						<p className="text-caption text-fg-muted">{block.deactivate}</p>
					) : null}
				</FieldSpan>
			</FormSection>
		</ConfigDialog>
	);
}
