"use client";

import { parseDate } from "@internationalized/date";
import { useEffect, useRef, useState } from "react";
import { logAudit } from "@/entities/audit-entry";
import { createCost, updateCost, useCosts } from "@/entities/cost";
import { useCostTypes } from "@/entities/cost-type";
import { useProgramSettings } from "@/entities/program-settings";
import { useTaxRates } from "@/entities/tax-rate";
import { useTickets } from "@/entities/ticket";
import { localDate } from "@/shared/lib/format";
import { msg } from "@/shared/lib/messages";
import { useSession } from "@/shared/lib/session";
import {
	costPaid,
	isInvoiced,
	lineTaxRateFor,
	roundHalfEven,
} from "@/shared/lib/ticket-money";
import { useDialogParam } from "@/shared/lib/use-dialog-param";
import {
	CAD,
	ConfirmDialog,
	DatePicker,
	type DateValue,
	type FieldErrorRef,
	FieldSpan,
	FormDialog,
	FormSection,
	type Key,
	Link,
	NumberField,
	Select,
	TextField,
	toast,
} from "@/shared/ui";

export interface BillingExpenseDialogProps {
	ticketId: string;
	/** `?cost=<id>`: edit that disbursement; empty, unknown or deleted: add a new one. */
	costId?: string;
	/** Delete (ROLE-ADMIN, edit mode): the page opens the reason box. */
	onRequestDelete: (costId: string) => void;
}

interface Draft {
	type: Key | null;
	description: string;
	date: DateValue | null;
	amount: number;
	tax: Key | null;
	notes: string;
}

const F = {
	type: "select-billing-expense-type",
	description: "input-billing-expense-description",
	date: "input-billing-expense-date",
	amount: "input-billing-expense-amount",
	tax: "select-billing-expense-tax",
} as const;

/** Add or edit a disbursement of a ticket (SCR-BIL-03, REQ-BIL-05). Opens with `?dialog=billing-expense[&cost=<id>]`. */
export function BillingExpenseDialog(props: BillingExpenseDialogProps) {
	const dialog = useDialogParam("billing-expense", { clear: ["cost"] });
	if (!dialog.isOpen) return null;
	return (
		<ExpenseDialogBody
			{...props}
			key={props.costId ?? "new"}
			onClose={dialog.close}
			onOpenChange={dialog.onOpenChange}
		/>
	);
}

function ExpenseDialogBody({
	ticketId,
	costId,
	onRequestDelete,
	onClose,
	onOpenChange,
}: BillingExpenseDialogProps & {
	onClose: () => void;
	onOpenChange: (open: boolean) => void;
}) {
	const session = useSession();
	const userId = session?.id ?? "";
	const isAdmin = session?.role === "ROLE-ADMIN";
	const tickets = useTickets();
	const costs = useCosts();
	const costTypes = useCostTypes();
	const taxRates = useTaxRates();
	const [settings] = useProgramSettings();

	const ticket = tickets.find((t) => t.id === ticketId);
	const existing = costId
		? costs.find(
				(c) => c.id === costId && c.fkTicketID === ticketId && !c.ynDeleted,
			)
		: undefined;

	// A disbursement on an issued invoice is locked (BR-BIL-05): opened by URL, it closes at once.
	const locked = existing !== undefined && isInvoiced(existing);
	const closing = useRef(false);
	useEffect(() => {
		if (locked && !closing.current) {
			closing.current = true;
			toast.error(msg("MSG_GLOBAL_E07"));
			onClose();
		}
	}, [locked, onClose]);

	const exemptId = taxRates.find((t) => t.SystemCode === "exempt")?.id ?? null;
	const defaultTax = (date: string) =>
		ticket
			? (lineTaxRateFor(
					ticket.fkTaxRateID,
					date,
					taxRates,
					settings?.fkTaxRateID,
				)?.id ?? null)
			: null;

	const [draft, setDraft] = useState<Draft>(() => {
		if (existing)
			return {
				type: existing.fkCostTypeID,
				description: existing.Description,
				date: parseDate(existing.DateCostIncurred),
				amount: existing.Amount,
				tax: existing.fkTaxRateID,
				notes: existing.CostNotes ?? "",
			};
		const today = localDate();
		return {
			type: null,
			description: "",
			date: parseDate(today),
			amount: Number.NaN,
			tax: defaultTax(today),
			notes: "",
		};
	});
	const [pendingTax, setPendingTax] = useState<Key | null>(null);
	const pendingRef = useRef<Key | null>(null);
	const [errors, setErrors] = useState<FieldErrorRef[]>([]);
	const [fieldText, setFieldText] = useState<Record<string, string>>({});
	const set = <K extends keyof Draft>(key: K, value: Draft[K]) =>
		setDraft((d) => ({ ...d, [key]: value }));
	const invalid = (field: string) => errors.some((e) => e.field === field);

	const typeOptions = costTypes
		.filter(
			(c) => !c.ynDeleted && (c.ynActive || c.id === existing?.fkCostTypeID),
		)
		.map((c) => ({ id: c.id, label: c.Description }));
	const taxOptions = taxRates
		.filter(
			(t) => !t.ynDeleted && (t.ynIsActive || t.id === existing?.fkTaxRateID),
		)
		.map((t) => ({ id: t.id, label: t.TaxRateName }));

	const chooseType = (k: Key | null) => {
		const type = costTypes.find((c) => c.id === k);
		setDraft((d) => ({
			...d,
			type: k,
			// A tax-exempt type fills the exempt tax and never asks to add tax (BR-BIL-14);
			// another type goes back to the ticket's default tax.
			tax: type?.ynTaxExempt
				? exemptId
				: d.date
					? defaultTax(d.date.toString())
					: d.tax,
		}));
	};

	const chooseTax = (k: Key | null) => {
		const amount = draft.amount;
		if (k !== draft.tax && !Number.isNaN(amount) && amount !== 0) {
			pendingRef.current = k;
			setPendingTax(k);
		} else set("tax", k);
	};

	// MSG_BIL_C01: both buttons apply the new tax; "Add tax" also adds it to the amount (BR-BIL-14, CBR-14).
	// The dialog calls onConfirm and then closes, so the ref keeps the second call from applying twice.
	const applyPendingTax = (addTax: boolean) => {
		const next = pendingRef.current;
		if (next === null) return;
		pendingRef.current = null;
		const rate = taxRates.find((t) => t.id === next)?.TaxRate ?? 0;
		setDraft((d) => ({
			...d,
			tax: next,
			amount: addTax ? roundHalfEven(d.amount * (1 + rate / 100)) : d.amount,
		}));
		setPendingTax(null);
	};

	const submit = () => {
		const missing: FieldErrorRef[] = [];
		const text: Record<string, string> = {};
		if (draft.type === null)
			missing.push({ field: F.type, label: "Description" });
		if (draft.description.trim() === "")
			missing.push({ field: F.description, label: "Expense Description" });
		if (draft.date === null)
			missing.push({ field: F.date, label: "Date Expense Incurred" });
		else if (draft.date.toString() > localDate()) {
			missing.push({ field: F.date, label: "Date Expense Incurred" });
			text[F.date] = msg("MSG_GLOBAL_E29");
		}
		if (Number.isNaN(draft.amount))
			missing.push({ field: F.amount, label: "Total Amount" });
		else if (draft.amount <= 0) {
			missing.push({ field: F.amount, label: "Total Amount" });
			text[F.amount] = `Total Amount ${msg("MSG_GLOBAL_E31")}`;
		}
		if (draft.tax === null) missing.push({ field: F.tax, label: "Tax" });
		setErrors(missing);
		setFieldText(text);
		if (missing.length || !draft.type || !draft.date || !draft.tax) return;

		const fields = {
			fkCostTypeID: String(draft.type),
			Description: draft.description.trim(),
			DateCostIncurred: draft.date.toString(),
			Amount: draft.amount,
			fkTaxRateID: String(draft.tax),
			CostNotes: draft.notes.trim() || undefined,
		};
		if (existing) {
			// Balance keeps what was already paid or written off (REQ-BIL-09).
			updateCost(existing.id, {
				...fields,
				Balance: roundHalfEven(
					fields.Amount - costPaid(existing) - existing.WriteOffAmount,
				),
			});
			const audited: (keyof typeof fields)[] = [
				"fkCostTypeID",
				"Description",
				"DateCostIncurred",
				"Amount",
				"fkTaxRateID",
				"CostNotes",
			];
			for (const field of audited)
				if (fields[field] !== existing[field])
					logAudit({
						entity: "Cost",
						recordId: existing.id,
						action: "Updated",
						field,
						oldValue: existing[field],
						newValue: fields[field],
						userId,
					});
		} else if (ticket) {
			const created = createCost({
				...fields,
				fkTicketID: ticket.id,
				fkClientID: ticket.fkClientID,
				Balance: fields.Amount,
				WriteOffAmount: 0,
				ynDeleted: false,
				ynDeletedWithTicket: false,
			});
			logAudit({
				entity: "Cost",
				recordId: created.id,
				action: "Created",
				userId,
			});
		}
		toast.success("Disbursement saved");
		onClose();
	};

	return (
		<>
			<FormDialog
				errors={errors}
				isOpen
				onDelete={
					existing && isAdmin && !locked
						? () => onRequestDelete(existing.id)
						: undefined
				}
				onOpenChange={(open) => {
					if (!open) setErrors([]);
					onOpenChange(open);
				}}
				onSubmit={submit}
				slug="billing-expense"
				title={`${existing ? "Edit Disbursement" : "Add Disbursement"}${ticket ? ` · ${ticket.POT}` : ""}`}
			>
				<FormSection title="Disbursement">
					<FieldSpan span={3}>
						<Select
							data-testid={F.type}
							description={
								<>
									{typeOptions.length === 0 ? "Add a cost type first. " : null}
									<Link
										data-testid="billing-expense-link-manage-types"
										href="/billing/cost-types"
									>
										Manage cost types
									</Link>
								</>
							}
							isInvalid={invalid(F.type)}
							isRequired
							label="Description"
							onChange={chooseType}
							options={typeOptions}
							value={draft.type}
						/>
					</FieldSpan>
					<FieldSpan span={3}>
						<TextField
							data-testid={F.description}
							isInvalid={invalid(F.description)}
							isRequired
							label="Expense Description"
							maxLength={50}
							onChange={(v) => set("description", v)}
							value={draft.description}
						/>
					</FieldSpan>
					<FieldSpan span={2}>
						<DatePicker
							data-testid={F.date}
							error={fieldText[F.date]}
							isInvalid={invalid(F.date)}
							isRequired
							label="Date Expense Incurred"
							onChange={(v) => set("date", v)}
							value={draft.date}
						/>
					</FieldSpan>
					<FieldSpan span={2}>
						<NumberField
							data-testid={F.amount}
							error={fieldText[F.amount]}
							formatOptions={CAD}
							isInvalid={invalid(F.amount)}
							isRequired
							label="Total Amount"
							minValue={0}
							onChange={(v) => set("amount", v)}
							value={draft.amount}
						/>
					</FieldSpan>
					<FieldSpan span={2}>
						<Select
							data-testid={F.tax}
							isInvalid={invalid(F.tax)}
							isRequired
							label="Tax"
							onChange={chooseTax}
							options={taxOptions}
							value={draft.tax}
						/>
					</FieldSpan>
					<FieldSpan span={6}>
						<TextField
							data-testid="input-billing-expense-notes"
							label="Notes"
							maxLength={50}
							onChange={(v) => set("notes", v)}
							value={draft.notes}
						/>
					</FieldSpan>
				</FormSection>
			</FormDialog>
			<ConfirmDialog
				confirmLabel="Add tax"
				data-testid="dlg-billing-expense-tax"
				isOpen={pendingTax !== null}
				message={msg("MSG_BIL_C01")}
				onConfirm={() => applyPendingTax(true)}
				onOpenChange={(open) => {
					if (!open) applyPendingTax(false);
				}}
				title="Add tax to the amount?"
			/>
		</>
	);
}
