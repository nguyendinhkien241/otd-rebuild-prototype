"use client";

import { useSearchParams } from "next/navigation";
import { useState } from "react";
import {
	BankTypeSystemCodeLabels,
	getBankType,
	updateBankType,
	useBankTypes,
} from "@/entities/bank-type";
import {
	createPaymentType,
	getPaymentType,
	type PaymentType,
	PaymentTypeSystemCodeLabels,
	updatePaymentType,
	usePaymentTypes,
} from "@/entities/payment-type";
import {
	auditChanges,
	auditCreated,
	auditSoftDeleted,
	ConfigDialog,
	type FieldIssue,
	lifecycleBlock,
	plainLabel,
	useFieldIssues,
} from "@/features/firm-setup-core";
import { msg } from "@/shared/lib/messages";
import { useSession } from "@/shared/lib/session";
import { useDialogParam } from "@/shared/lib/use-dialog-param";
import {
	Checkbox,
	FieldSpan,
	FormSection,
	ReadOnlyField,
	TextField,
	toast,
} from "@/shared/ui";

const SLUG = "firm-setup-payment-type";

interface Draft {
	description: string;
	refund: boolean;
	active: boolean;
}

/** Add or edit a payment type; with `&type=bank-type` edit the label of an account type (REQ-FIRM-06). */
export function PaymentTypeDialog() {
	const dialog = useDialogParam(SLUG, { clear: ["id", "type"] });
	const params = useSearchParams();
	if (!dialog.isOpen) return null;
	const id = params?.get("id") ?? undefined;
	const isBank = params?.get("type") === "bank-type";
	return (
		<PaymentTypeForm
			close={dialog.close}
			isBank={isBank}
			key={`${isBank ? "bank" : "pay"}-${id ?? "new"}`}
			onOpenChange={dialog.onOpenChange}
			recordId={id}
		/>
	);
}

function PaymentTypeForm({
	recordId,
	isBank,
	close,
	onOpenChange,
}: {
	recordId: string | undefined;
	isBank: boolean;
	close: () => void;
	onOpenChange: (open: boolean) => void;
}) {
	const userId = useSession()?.id ?? "";
	usePaymentTypes();
	useBankTypes();
	const bank = isBank && recordId ? getBankType(recordId) : undefined;
	const existing: PaymentType | undefined =
		!isBank && recordId ? getPaymentType(recordId) : undefined;
	const [draft, setDraft] = useState<Draft>(() => ({
		description: bank?.BankType ?? existing?.Description ?? "",
		refund: existing?.ynRefund ?? false,
		active: existing?.ynIsActive ?? true,
	}));
	const [saving, setSaving] = useState(false);
	const issues = useFieldIssues();
	const set = <K extends keyof Draft>(key: K, value: Draft[K]) => {
		setDraft((d) => ({ ...d, [key]: value }));
		issues.clear(key);
	};
	const block = existing ? lifecycleBlock("PaymentType", existing) : {};
	const refundReason = existing?.SystemCode
		? msg("MSG_GLOBAL_E28")
		: block.locked
			? msg("MSG_FIRM_E06")
			: undefined;
	const label = isBank ? "Account Type" : "Description";

	const submit = () => {
		const found: Record<string, FieldIssue> = {};
		if (!draft.description.trim())
			found.description = { field: "input-payment-type-description", label };
		issues.replace(found);
		if (Object.keys(found).length) return;
		setSaving(true);
		const text = draft.description.trim();
		if (bank) {
			updateBankType(bank.id, { BankType: text });
			auditChanges("BankType", bank.id, userId, [
				["Account Type", bank.BankType, text],
			]);
			toast.success("Account type saved");
		} else {
			const values = {
				Description: text,
				ynRefund: draft.refund,
				ynIsActive: draft.active,
			};
			if (existing) {
				updatePaymentType(existing.id, values);
				auditChanges("PaymentType", existing.id, userId, [
					["Description", existing.Description, values.Description],
					["Refund", existing.ynRefund, values.ynRefund],
					["Active", existing.ynIsActive, values.ynIsActive],
				]);
			} else {
				const created = createPaymentType({ ...values, ynDeleted: false });
				auditCreated("PaymentType", created.id, userId);
			}
			toast.success("Payment type saved");
		}
		close();
	};

	const title = bank
		? `Edit Account Type: ${bank.BankType}`
		: existing
			? `Edit Payment Type: ${existing.Description}`
			: "New Payment Type";

	return (
		<ConfigDialog
			errors={issues.summary}
			isPending={saving}
			onOpenChange={onOpenChange}
			onSubmit={submit}
			remove={
				// only a type the user added can be deleted
				existing && !existing.SystemCode
					? {
							noun: "Payment Type",
							name: existing.Description,
							blocked: block.delete,
							onConfirm: (reason) => {
								updatePaymentType(existing.id, { ynDeleted: true });
								auditSoftDeleted("PaymentType", existing.id, userId, reason);
								toast.success("Payment type deleted");
								close();
							},
						}
					: undefined
			}
			size="md"
			slug={SLUG}
			title={title}
		>
			<FormSection>
				<FieldSpan span={6}>
					<TextField
						data-testid="input-payment-type-description"
						{...issues.props("description")}
						isRequired
						label={label}
						onChange={(v) => set("description", v)}
						value={draft.description}
					/>
				</FieldSpan>
				{bank || existing?.SystemCode ? (
					<FieldSpan span={6}>
						<ReadOnlyField label="System Code">
							{bank
								? BankTypeSystemCodeLabels[bank.SystemCode]
								: plainLabel(
										PaymentTypeSystemCodeLabels[
											existing?.SystemCode as keyof typeof PaymentTypeSystemCodeLabels
										],
									)}
						</ReadOnlyField>
					</FieldSpan>
				) : null}
				{bank ? null : (
					<>
						<FieldSpan span={6}>
							<Checkbox
								data-testid="input-payment-type-refund"
								isDisabled={Boolean(refundReason)}
								isSelected={draft.refund}
								onChange={(v) => set("refund", v)}
							>
								Refund
							</Checkbox>
							{refundReason ? (
								<p className="text-caption text-fg-muted">{refundReason}</p>
							) : null}
						</FieldSpan>
						<FieldSpan span={6}>
							<Checkbox
								data-testid="input-payment-type-active"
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
					</>
				)}
			</FormSection>
		</ConfigDialog>
	);
}
