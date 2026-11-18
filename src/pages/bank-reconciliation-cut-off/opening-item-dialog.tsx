"use client";

import { useState } from "react";
import { logAudit } from "@/entities/audit-entry";
import {
	createBankTransaction,
	useBankTransactions,
} from "@/entities/bank-transaction";
import { localDate } from "@/shared/lib/format";
import { msg } from "@/shared/lib/messages";
import { useSession } from "@/shared/lib/session";
import {
	CAD,
	DatePicker,
	type DateValue,
	type FieldErrorRef,
	FieldSpan,
	FormDialog,
	FormSection,
	type Key,
	NumberField,
	ReadOnlyField,
	Select,
	TextField,
	toast,
} from "@/shared/ui";

const SLUG = "bank-reconciliation-opening-item";
const F = {
	type: `select-${SLUG}-type`,
	date: `input-${SLUG}-date`,
	cheque: `input-${SLUG}-cheque-number`,
	amount: `input-${SLUG}-amount`,
	notes: `input-${SLUG}-notes`,
};
/** BankTransactionType ids of the two opening kinds (D-BNK-27). */
const CHEQUE = "btt-0002";
const DEPOSIT = "btt-0003";

/** Add Opening Item (REQ-BNK-08): an outstanding cheque or deposit of the old system, dated before the cut-off date.
 *  Opened by state from the cut-off page. */
export function OpeningItemDialog({
	accountId,
	accountName,
	cutOff,
	isOpen,
	onClose,
}: {
	accountId: string;
	accountName: string;
	/** The cut-off date being set, "YYYY-MM-DD". */
	cutOff: string;
	isOpen: boolean;
	onClose: () => void;
}) {
	if (!isOpen) return null;
	return (
		<Form
			accountId={accountId}
			accountName={accountName}
			cutOff={cutOff}
			onClose={onClose}
		/>
	);
}

function Form({
	accountId,
	accountName,
	cutOff,
	onClose,
}: {
	accountId: string;
	accountName: string;
	cutOff: string;
	onClose: () => void;
}) {
	const session = useSession();
	const existing = useBankTransactions();
	const [type, setType] = useState<Key | null>(CHEQUE);
	const [date, setDate] = useState<DateValue | null>(null);
	const [cheque, setCheque] = useState("");
	const [amount, setAmount] = useState<number>(Number.NaN);
	const [notes, setNotes] = useState("");
	const [errors, setErrors] = useState<FieldErrorRef[]>([]);
	const [errorText, setErrorText] = useState<Record<string, string>>({});
	const [saving, setSaving] = useState(false);
	const invalid = (field: string) => errors.some((e) => e.field === field);
	const isCheque = type === CHEQUE;

	const submit = () => {
		if (saving) return;
		const refs: FieldErrorRef[] = [];
		const text: Record<string, string> = {};
		const add = (field: string, label: string, message: string) => {
			refs.push({ field, label });
			text[field] = message;
		};
		const iso = date?.toString() ?? "";
		if (!iso) add(F.date, "Date", msg("MSG_BNK_E06"));
		else if (iso >= cutOff)
			add(F.date, "Date", msg("MSG_BNK_E08", { ngay_cat: cutOff }));
		const number = cheque.trim();
		if (isCheque) {
			const used = existing.some(
				(t) =>
					t.fkBankAccountID === accountId &&
					!t.ynDeleted &&
					t.fkBankTransactionTypeID === CHEQUE &&
					t.ChequeNumber?.trim().toLowerCase() === number.toLowerCase(),
			);
			if (!number || used) add(F.cheque, "Cheque #", msg("MSG_BNK_E09"));
		}
		if (Number.isNaN(amount) || amount <= 0)
			add(F.amount, "Amount", msg("MSG_GLOBAL_E23"));
		setErrors(refs);
		setErrorText(text);
		if (refs.length) return;

		setSaving(true);
		const userId = session?.id ?? "";
		const now = new Date();
		const saved = createBankTransaction({
			DateTimeStamp: `${localDate(now)}T${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}:00`,
			fkBankAccountID: accountId,
			Date: iso,
			DebitAmount: isCheque ? amount : 0,
			CreditAmount: isCheque ? 0 : amount,
			ChequeNumber: isCheque ? number : undefined,
			fkBankTransactionTypeID: String(type ?? DEPOSIT),
			fkUserID: userId,
			Notes: notes.trim() || undefined,
			ynDeleted: false,
		});
		logAudit({
			entity: "BankTransaction",
			recordId: saved.id,
			action: "Created",
			userId,
		});
		toast.success("Opening item added");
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
			title={`Add Opening Item: ${accountName}`}
		>
			<FormSection title="Opening item">
				<FieldSpan span={6}>
					<ReadOnlyField label="Cut-off date">{cutOff}</ReadOnlyField>
				</FieldSpan>
				<FieldSpan span={6}>
					<Select
						data-testid={F.type}
						isRequired
						label="Type"
						onChange={(k) => setType(k)}
						options={[
							{ id: CHEQUE, label: "Opening outstanding cheque" },
							{ id: DEPOSIT, label: "Opening outstanding deposit" },
						]}
						value={type}
					/>
				</FieldSpan>
				<FieldSpan span={3}>
					<DatePicker
						data-testid={F.date}
						description="Before the cut-off date."
						error={errorText[F.date]}
						isInvalid={invalid(F.date)}
						isRequired
						label="Date"
						onChange={setDate}
						value={date}
					/>
				</FieldSpan>
				{isCheque ? (
					<FieldSpan span={3}>
						<TextField
							data-testid={F.cheque}
							error={errorText[F.cheque]}
							isInvalid={invalid(F.cheque)}
							isRequired
							label="Cheque #"
							onChange={setCheque}
							value={cheque}
						/>
					</FieldSpan>
				) : null}
				<FieldSpan span={3}>
					<NumberField
						data-testid={F.amount}
						error={errorText[F.amount]}
						formatOptions={CAD}
						isInvalid={invalid(F.amount)}
						isRequired
						label="Amount"
						onChange={setAmount}
						placeholder="$0.00"
						value={amount}
					/>
				</FieldSpan>
				<FieldSpan span={6}>
					<TextField
						data-testid={F.notes}
						label="Notes"
						maxLength={200}
						onChange={setNotes}
						value={notes}
					/>
				</FieldSpan>
			</FormSection>
		</FormDialog>
	);
}
