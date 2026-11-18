"use client";

import { useSearchParams } from "next/navigation";
import { useState } from "react";
import {
	type BankAccount,
	createBankAccount,
	getBankAccount,
	updateBankAccount,
	useBankAccounts,
} from "@/entities/bank-account";
import { useBankTypes } from "@/entities/bank-type";
import {
	auditChanges,
	auditCreated,
	auditSoftDeleted,
	ConfigDialog,
	type FieldIssue,
	lifecycleBlock,
	useFieldIssues,
} from "@/features/firm-setup-core";
import { msg } from "@/shared/lib/messages";
import { useSession } from "@/shared/lib/session";
import { useDialogParam } from "@/shared/lib/use-dialog-param";
import {
	CAD,
	Checkbox,
	FieldSpan,
	FormSection,
	NumberField,
	Select,
	TextField,
	toast,
} from "@/shared/ui";

const SLUG = "firm-setup-bank-account";

interface Draft {
	name: string;
	bank: string;
	holder: string;
	number: string;
	type: string | null;
	balance: number;
	active: boolean;
}

function draftOf(a: BankAccount | undefined): Draft {
	return {
		name: a?.AccountName ?? "",
		bank: a?.BankName ?? "",
		holder: a?.AccountHolder ?? "",
		number: a?.AccountNumber ?? "",
		type: a?.fkBankTypeID ?? null,
		balance: a?.StartingBalance ?? Number.NaN,
		active: a?.ynIsActive ?? true,
	};
}

/** Add or edit a bank account (REQ-FIRM-05). `?dialog=firm-setup-bank-account[&id=<bka>]`. */
export function BankAccountDialog() {
	const dialog = useDialogParam(SLUG, { clear: ["id"] });
	const id = useSearchParams()?.get("id") ?? undefined;
	if (!dialog.isOpen) return null;
	return (
		<BankAccountForm
			accountId={id}
			close={dialog.close}
			key={id ?? "new"}
			onOpenChange={dialog.onOpenChange}
		/>
	);
}

function BankAccountForm({
	accountId,
	close,
	onOpenChange,
}: {
	accountId: string | undefined;
	close: () => void;
	onOpenChange: (open: boolean) => void;
}) {
	const userId = useSession()?.id ?? "";
	const accounts = useBankAccounts();
	const types = useBankTypes();
	const existing = accountId ? getBankAccount(accountId) : undefined;
	const [draft, setDraft] = useState<Draft>(() => draftOf(existing));
	const [saving, setSaving] = useState(false);
	const issues = useFieldIssues();
	const set = <K extends keyof Draft>(key: K, value: Draft[K]) => {
		setDraft((d) => ({ ...d, [key]: value }));
		issues.clear(key);
	};
	const block = existing ? lifecycleBlock("BankAccount", existing) : {};
	const locked = Boolean(block.locked);
	const isTrust =
		types.find((t) => t.id === draft.type)?.SystemCode === "trust";
	const typeLabel = (id: string | undefined) =>
		types.find((t) => t.id === id)?.BankType ?? id;

	const submit = () => {
		const found: Record<string, FieldIssue> = {};
		const need = (
			key: keyof Draft,
			field: string,
			label: string,
			empty: boolean,
		) => {
			if (empty) found[key] = { field, label };
		};
		need("name", "input-bank-account-name", "Account Name", !draft.name.trim());
		need(
			"bank",
			"input-bank-account-bank-name",
			"Bank Name",
			!draft.bank.trim(),
		);
		need(
			"number",
			"input-bank-account-number",
			"Account Number",
			!draft.number.trim(),
		);
		need("type", "select-bank-account-type", "Type", !draft.type);
		const balance = isTrust ? 0 : draft.balance;
		need(
			"balance",
			"input-bank-account-starting-balance",
			"Starting Balance",
			Number.isNaN(balance),
		);
		const number = draft.number.trim();
		if (
			number &&
			accounts.some(
				(a) => a.id !== existing?.id && a.AccountNumber.trim() === number,
			)
		)
			found.number = {
				field: "input-bank-account-number",
				label: "Account Number",
				message: msg("MSG_FIRM_E17"),
			};
		issues.replace(found);
		if (Object.keys(found).length) return;

		setSaving(true);
		const values = {
			AccountName: draft.name.trim(),
			BankName: draft.bank.trim(),
			AccountHolder: draft.holder.trim() || undefined,
			AccountNumber: number,
			fkBankTypeID: draft.type as string,
			StartingBalance: balance,
			ynIsActive: draft.active,
		};
		if (existing) {
			updateBankAccount(existing.id, values);
			auditChanges("BankAccount", existing.id, userId, [
				["Account Name", existing.AccountName, values.AccountName],
				["Bank Name", existing.BankName, values.BankName],
				["Account Holder", existing.AccountHolder, values.AccountHolder],
				["Account Number", existing.AccountNumber, values.AccountNumber],
				[
					"Type",
					typeLabel(existing.fkBankTypeID),
					typeLabel(values.fkBankTypeID),
				],
				["Starting Balance", existing.StartingBalance, values.StartingBalance],
				["Active", existing.ynIsActive, values.ynIsActive],
			]);
		} else {
			const created = createBankAccount({ ...values, ynDeleted: false });
			auditCreated("BankAccount", created.id, userId);
		}
		toast.success("Bank account saved");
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
							noun: "Bank Account",
							name: existing.AccountName,
							blocked: block.delete,
							onConfirm: (reason) => {
								updateBankAccount(existing.id, { ynDeleted: true });
								auditSoftDeleted("BankAccount", existing.id, userId, reason);
								toast.success("Bank account deleted");
								close();
							},
						}
					: undefined
			}
			slug={SLUG}
			title={
				existing
					? `Edit Bank Account: ${existing.AccountName}`
					: "New Bank Account"
			}
		>
			<FormSection>
				<FieldSpan span={3}>
					<TextField
						data-testid="input-bank-account-name"
						{...issues.props("name")}
						isRequired
						label="Account Name"
						onChange={(v) => set("name", v)}
						value={draft.name}
					/>
				</FieldSpan>
				<FieldSpan span={3}>
					<TextField
						data-testid="input-bank-account-bank-name"
						{...issues.props("bank")}
						isRequired
						label="Bank Name"
						onChange={(v) => set("bank", v)}
						value={draft.bank}
					/>
				</FieldSpan>
				<FieldSpan span={3}>
					<TextField
						data-testid="input-bank-account-holder"
						label="Account Holder"
						onChange={(v) => set("holder", v)}
						value={draft.holder}
					/>
				</FieldSpan>
				<FieldSpan span={3}>
					<TextField
						data-testid="input-bank-account-number"
						description={locked ? msg("MSG_FIRM_E06") : undefined}
						{...issues.props("number")}
						isDisabled={locked}
						isRequired
						label="Account Number"
						onChange={(v) => set("number", v)}
						value={draft.number}
					/>
				</FieldSpan>
				<FieldSpan span={3}>
					<Select
						data-testid="select-bank-account-type"
						description={locked ? msg("MSG_FIRM_E06") : undefined}
						{...issues.props("type")}
						isDisabled={locked}
						isRequired
						label="Type"
						onChange={(k) => {
							set("type", k === null ? null : String(k));
							if (types.find((t) => t.id === k)?.SystemCode === "trust")
								set("balance", 0);
						}}
						options={types.map((t) => ({ id: t.id, label: t.BankType }))}
						value={draft.type}
					/>
				</FieldSpan>
				<FieldSpan span={3}>
					<NumberField
						data-testid="input-bank-account-starting-balance"
						description={
							isTrust
								? "A trust account always starts at $0.00."
								: locked
									? msg("MSG_FIRM_E06")
									: undefined
						}
						formatOptions={CAD}
						{...issues.props("balance")}
						isDisabled={isTrust || locked}
						isRequired
						label="Starting Balance"
						onChange={(v) => set("balance", v)}
						value={isTrust ? 0 : draft.balance}
					/>
				</FieldSpan>
				<FieldSpan span={6}>
					<Checkbox
						data-testid="input-bank-account-active"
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
