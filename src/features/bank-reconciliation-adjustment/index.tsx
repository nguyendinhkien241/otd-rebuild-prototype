"use client";

import { parseDate } from "@internationalized/date";
import { useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { logAudit } from "@/entities/audit-entry";
import { useBankAccounts } from "@/entities/bank-account";
import { useBankAccountReconcileds } from "@/entities/bank-account-reconciled";
import { createBankTransaction } from "@/entities/bank-transaction";
import { useBankTypes } from "@/entities/bank-type";
import { localDate } from "@/shared/lib/format";
import { msg } from "@/shared/lib/messages";
import {
	formatMonth,
	monthEnd,
	monthKey,
	monthStart,
	nextMonthToReconcile,
} from "@/shared/lib/reconcile";
import { useSession } from "@/shared/lib/session";
import { useDialogParam } from "@/shared/lib/use-dialog-param";
import {
	CAD,
	DatePicker,
	type DateValue,
	type FieldErrorRef,
	FieldSpan,
	FormDialog,
	FormSection,
	NumberField,
	ReadOnlyField,
	TextField,
	toast,
} from "@/shared/ui";

const SLUG = "bank-reconciliation-adjustment";
const F = {
	date: "input-bank-reconciliation-adjustment-date",
	amount: "input-bank-reconciliation-adjustment-amount",
	reason: "input-bank-reconciliation-adjustment-reason",
};

/** Bank Error/Adjustment (SCR-BNK-02, REQ-BNK-04): a bank error or adjustment inside the month being reconciled.
 *  Open with `?dialog=bank-reconciliation-adjustment&account=<id>&month=<YYYY-MM>`; closing keeps `account` and `month`. */
export function BankReconciliationAdjustmentDialog() {
	const dialog = useDialogParam(SLUG, { clear: [] });
	if (!dialog.isOpen) return null;
	return <AdjustmentForm onClose={dialog.close} />;
}

function AdjustmentForm({ onClose }: { onClose: () => void }) {
	const params = useSearchParams();
	const session = useSession();
	const accounts = useBankAccounts();
	const bankTypes = useBankTypes();
	const closed = useBankAccountReconcileds();
	// Same defaults as the page: the account in the URL, else the first trust account with a cut-off date;
	// the month in the URL, else the next month to reconcile.
	const trust = new Set(
		bankTypes.filter((t) => t.SystemCode === "trust").map((t) => t.id),
	);
	const trustAccounts = accounts.filter(
		(a) => trust.has(a.fkBankTypeID) && a.ynIsActive && !a.ynDeleted,
	);
	const account =
		trustAccounts.find((a) => a.id === params?.get("account")) ??
		trustAccounts.find((a) => a.DateTimeStamp);
	const accountId = account?.id ?? "";
	const month =
		params?.get("month") ??
		(account ? nextMonthToReconcile(account, closed) : undefined) ??
		"";

	const from = account?.DateTimeStamp
		? [monthStart(month), account.DateTimeStamp.slice(0, 10)].sort().at(-1)
		: undefined;
	const to = month ? monthEnd(month) : "";
	const locked =
		!account ||
		!account.DateTimeStamp ||
		!month ||
		session?.role !== "ROLE-ADMIN" ||
		closed.some(
			(c) =>
				c.fkBankAccountID === accountId &&
				monthKey(c.DateReconciledFrom) === month,
		);
	const redirected = useRef(false);
	useEffect(() => {
		if (!locked || redirected.current) return;
		redirected.current = true;
		toast.error("This month cannot take new changes.");
		onClose();
	}, [locked, onClose]);

	const today = localDate();
	const [date, setDate] = useState<DateValue | null>(
		month
			? parseDate(today >= monthStart(month) && today <= to ? today : to)
			: null,
	);
	const [amount, setAmount] = useState<number>(Number.NaN);
	const [reason, setReason] = useState("");
	const [errors, setErrors] = useState<FieldErrorRef[]>([]);
	const [errorText, setErrorText] = useState<Record<string, string>>({});
	const [saving, setSaving] = useState(false);
	const invalid = (field: string) => errors.some((e) => e.field === field);

	const submit = () => {
		if (locked || saving || !account) return;
		const refs: FieldErrorRef[] = [];
		const text: Record<string, string> = {};
		const add = (
			field: string,
			label: string,
			code: Parameters<typeof msg>[0],
		) => {
			refs.push({ field, label });
			text[field] = msg(code);
		};
		const iso = date?.toString() ?? "";
		if (!iso) add(F.date, "Date of Adjustment", "MSG_BNK_E06");
		else if (!from || iso < from || iso > to)
			add(F.date, "Date of Adjustment", "MSG_BNK_E04");
		if (Number.isNaN(amount) || amount === 0)
			add(F.amount, "Amount of Adjustment", "MSG_BNK_E05");
		if (!reason.trim()) add(F.reason, "Reason for Adjustment", "MSG_BNK_E07");
		setErrors(refs);
		setErrorText(text);
		if (refs.length) return;

		setSaving(true);
		const userId = session?.id ?? "";
		const now = new Date();
		const saved = createBankTransaction({
			DateTimeStamp: `${localDate(now)}T${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}:00`,
			fkBankAccountID: account.id,
			Date: iso,
			DebitAmount: amount < 0 ? Math.abs(amount) : 0,
			CreditAmount: Math.max(amount, 0),
			fkBankTransactionTypeID: "btt-0001",
			fkUserID: userId,
			Notes: reason.trim(),
			ynDeleted: false,
		});
		logAudit({
			entity: "BankTransaction",
			recordId: saved.id,
			action: "Created",
			userId,
		});
		toast.success("Adjustment recorded");
		onClose();
	};

	return (
		<FormDialog
			errors={errors}
			isOpen
			isPending={saving}
			onOpenChange={(open) => {
				if (!open) onClose();
			}}
			onSubmit={submit}
			size="md"
			slug={SLUG}
			submitLabel="Save"
			title={`Bank Error/Adjustment: ${formatMonth(month || monthKey(today))}`}
		>
			<FormSection title="Adjustment">
				<FieldSpan span={6}>
					<ReadOnlyField label="Account">
						{account?.AccountName ?? ""}
					</ReadOnlyField>
				</FieldSpan>
				<FieldSpan span={3}>
					<DatePicker
						data-testid={F.date}
						error={errorText[F.date]}
						isInvalid={invalid(F.date)}
						isRequired
						label="Date of Adjustment"
						onChange={setDate}
						value={date}
					/>
				</FieldSpan>
				<FieldSpan span={3}>
					<NumberField
						data-testid={F.amount}
						description="Positive: money returned to trust. Negative: money taken out of trust."
						error={errorText[F.amount]}
						formatOptions={CAD}
						isInvalid={invalid(F.amount)}
						isRequired
						label="Amount of Adjustment"
						onChange={setAmount}
						value={amount}
					/>
				</FieldSpan>
				<FieldSpan span={6}>
					<TextField
						data-testid={F.reason}
						error={errorText[F.reason]}
						isInvalid={invalid(F.reason)}
						isRequired
						label="Reason for Adjustment"
						maxLength={200}
						multiline
						onChange={setReason}
						value={reason}
					/>
				</FieldSpan>
			</FormSection>
		</FormDialog>
	);
}
