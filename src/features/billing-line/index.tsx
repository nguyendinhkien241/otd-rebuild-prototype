"use client";

import { parseDate } from "@internationalized/date";
import { useEffect, useMemo, useRef, useState } from "react";
import { logAudit } from "@/entities/audit-entry";
import { useBillableItems } from "@/entities/billable-item";
import { useProgramSettings } from "@/entities/program-settings";
import { useRateTypes } from "@/entities/rate-type";
import { useTaxRates } from "@/entities/tax-rate";
import { useTickets } from "@/entities/ticket";
import {
	createTicketBillable,
	updateTicketBillable,
	useTicketBillables,
} from "@/entities/ticket-billable";
import { useUsers } from "@/entities/user";
import { formatMoney, localDate } from "@/shared/lib/format";
import { msg } from "@/shared/lib/messages";
import { useSession } from "@/shared/lib/session";
import {
	isInvoiced,
	lineSubTotal,
	lineTax,
	lineTaxRateFor,
} from "@/shared/lib/ticket-money";
import { useDialogParam } from "@/shared/lib/use-dialog-param";
import {
	CAD,
	ComboBox,
	DatePicker,
	type DateValue,
	type FieldErrorRef,
	FieldSpan,
	FormDialog,
	FormSection,
	type Key,
	Link,
	NumberField,
	ReadOnlyField,
	Select,
	TextField,
	toast,
} from "@/shared/ui";

export interface BillingLineDialogProps {
	ticketId: string;
	/** `?line=<id>`: edit that line; empty, unknown or deleted: add a new one. */
	lineId?: string;
	/** Delete (ROLE-ADMIN, edit mode): the page opens the reason box. */
	onRequestDelete: (lineId: string) => void;
}

interface Draft {
	item: Key | null;
	date: DateValue | null;
	rate: number;
	rateType: Key | null;
	qty: number;
	tax: Key | null;
	employee: Key | null;
	comments: string;
}

const F = {
	item: "input-billing-line-description",
	date: "input-billing-line-date-completed",
	rate: "input-billing-line-rate",
	rateType: "select-billing-line-rate-type",
	qty: "input-billing-line-qty",
	tax: "select-billing-line-tax",
} as const;

/** Add or edit a fee line of a ticket (SCR-BIL-02, REQ-BIL-01, 02). Opens with `?dialog=billing-line[&line=<id>]`. */
export function BillingLineDialog(props: BillingLineDialogProps) {
	const dialog = useDialogParam("billing-line", { clear: ["line"] });
	if (!dialog.isOpen) return null;
	return (
		<LineDialogBody
			{...props}
			key={props.lineId ?? "new"}
			onClose={dialog.close}
			onOpenChange={dialog.onOpenChange}
		/>
	);
}

function LineDialogBody({
	ticketId,
	lineId,
	onRequestDelete,
	onClose,
	onOpenChange,
}: BillingLineDialogProps & {
	onClose: () => void;
	onOpenChange: (open: boolean) => void;
}) {
	const session = useSession();
	const userId = session?.id ?? "";
	const isAdmin = session?.role === "ROLE-ADMIN";
	const tickets = useTickets();
	const lines = useTicketBillables();
	const items = useBillableItems();
	const rateTypes = useRateTypes();
	const taxRates = useTaxRates();
	const users = useUsers();
	const [settings] = useProgramSettings();

	const ticket = tickets.find((t) => t.id === ticketId);
	const existing = lineId
		? lines.find(
				(l) => l.id === lineId && l.fkTicketID === ticketId && !l.ynDeleted,
			)
		: undefined;

	// A line on an issued invoice is locked (BR-BIL-05): opened by URL, it closes at once.
	const locked = existing !== undefined && isInvoiced(existing);
	const closing = useRef(false);
	useEffect(() => {
		if (locked && !closing.current) {
			closing.current = true;
			toast.error(msg("MSG_GLOBAL_E07"));
			onClose();
		}
	}, [locked, onClose]);

	const defaultTax = (date: string) =>
		ticket
			? lineTaxRateFor(
					ticket.fkTaxRateID,
					date,
					taxRates,
					settings?.fkTaxRateID,
				)
			: undefined;

	const [draft, setDraft] = useState<Draft>(() => {
		if (existing)
			return {
				item: existing.fkBillableItemID,
				date: parseDate(existing.DateCompleted),
				rate: existing.Rate,
				rateType: existing.fkRateTypeID,
				qty: existing.Qty,
				tax: existing.fkTaxRateID,
				employee: existing.fkEmployeeID ?? null,
				comments: existing.Comments ?? "",
			};
		const today = localDate();
		return {
			item: null,
			date: parseDate(today),
			rate: Number.NaN,
			rateType: rateTypes.find((r) => r.SystemCode === "flat")?.id ?? null,
			qty: 1,
			tax: defaultTax(today)?.id ?? null,
			employee: userId || null,
			comments: "",
		};
	});
	const [taxTouched, setTaxTouched] = useState(false);
	const [errors, setErrors] = useState<FieldErrorRef[]>([]);
	const [fieldText, setFieldText] = useState<Record<string, string>>({});
	const set = <K extends keyof Draft>(key: K, value: Draft[K]) =>
		setDraft((d) => ({ ...d, [key]: value }));
	const invalid = (field: string) => errors.some((e) => e.field === field);

	const itemOptions = useMemo(
		() =>
			items
				.filter(
					(i) =>
						!i.ynDeleted && (i.ynActive || i.id === existing?.fkBillableItemID),
				)
				.map((i) => ({ id: i.id, label: i.Description })),
		[items, existing?.fkBillableItemID],
	);
	const taxOptions = taxRates
		.filter(
			(t) => !t.ynDeleted && (t.ynIsActive || t.id === existing?.fkTaxRateID),
		)
		.map((t) => ({ id: t.id, label: t.TaxRateName }));
	const employeeOptions = users
		.filter((u) => u.ynIsActive || u.id === existing?.fkEmployeeID)
		.map((u) => ({ id: u.id, label: u.FullName }));

	const taxPercent = taxRates.find((t) => t.id === draft.tax)?.TaxRate ?? 0;
	const subTotal =
		Number.isNaN(draft.rate) || Number.isNaN(draft.qty) || draft.tax === null
			? undefined
			: lineSubTotal(draft.rate, draft.qty, taxPercent);
	const noDefaultTax = !existing && !taxTouched && draft.tax === null;

	const submit = () => {
		const missing: FieldErrorRef[] = [];
		const text: Record<string, string> = {};
		if (draft.item === null)
			missing.push({ field: F.item, label: "Description of Billing" });
		if (draft.date === null)
			missing.push({ field: F.date, label: "Date Work Completed" });
		else if (draft.date.toString() > localDate()) {
			missing.push({ field: F.date, label: "Date Work Completed" });
			text[F.date] = msg("MSG_GLOBAL_E29");
		}
		if (Number.isNaN(draft.rate))
			missing.push({ field: F.rate, label: "Rate" });
		else if (draft.rate < 0) {
			missing.push({ field: F.rate, label: "Rate" });
			text[F.rate] = `Rate ${msg("MSG_GLOBAL_E31")}`;
		}
		if (draft.rateType === null)
			missing.push({ field: F.rateType, label: "Rate Type" });
		if (Number.isNaN(draft.qty))
			missing.push({ field: F.qty, label: "Qty/Hrs" });
		else if (draft.qty <= 0) {
			missing.push({ field: F.qty, label: "Qty/Hrs" });
			text[F.qty] = `Qty/Hrs ${msg("MSG_GLOBAL_E31")}`;
		}
		if (draft.tax === null) missing.push({ field: F.tax, label: "Tax" });
		setErrors(missing);
		setFieldText(text);
		if (
			missing.length ||
			!draft.item ||
			!draft.date ||
			!draft.rateType ||
			!draft.tax
		)
			return;

		const date = draft.date.toString();
		const fields = {
			fkBillableItemID: String(draft.item),
			DateCompleted: date,
			Rate: draft.rate,
			fkRateTypeID: String(draft.rateType),
			Qty: draft.qty,
			fkTaxRateID: String(draft.tax),
			Tax: lineTax(draft.rate, draft.qty, taxPercent),
			SubTotal: lineSubTotal(draft.rate, draft.qty, taxPercent),
			fkEmployeeID:
				draft.employee === null ? undefined : String(draft.employee),
			Comments: draft.comments.trim() || undefined,
		};
		if (existing) {
			updateTicketBillable(existing.id, fields);
			const audited: (keyof typeof fields)[] = [
				"fkBillableItemID",
				"DateCompleted",
				"Rate",
				"fkRateTypeID",
				"Qty",
				"fkTaxRateID",
				"fkEmployeeID",
				"Comments",
			];
			for (const field of audited)
				if (fields[field] !== existing[field])
					logAudit({
						entity: "TicketBillable",
						recordId: existing.id,
						action: "Updated",
						field,
						oldValue: existing[field],
						newValue: fields[field],
						userId,
					});
		} else if (ticket) {
			const now = new Date();
			const created = createTicketBillable({
				...fields,
				fkTicketID: ticket.id,
				fkClientID: ticket.fkClientID,
				TotalPaid: 0,
				WriteOffAmount: 0,
				DateEntered: localDate(now),
				TimeEntered: `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`,
				ynDeleted: false,
				ynDeletedWithTicket: false,
			});
			logAudit({
				entity: "TicketBillable",
				recordId: created.id,
				action: "Created",
				userId,
			});
		}
		toast.success("Billing line saved");
		onClose();
	};

	const noItems = itemOptions.length === 0;

	return (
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
			slug="billing-line"
			title={`${existing ? "Edit Billing" : "Add Billing"}${ticket ? ` · ${ticket.POT}` : ""}`}
		>
			<FormSection title="Billing line">
				<FieldSpan span={4}>
					<ComboBox
						data-testid={F.item}
						description={
							<>
								{noItems ? "Add a billable item first. " : null}
								<Link
									data-testid="billing-line-link-manage-items"
									href="/billing/items"
								>
									Manage billable items
								</Link>
							</>
						}
						error={fieldText[F.item]}
						isInvalid={invalid(F.item)}
						isRequired
						label="Description of Billing"
						onSelectionChange={(k) => {
							setDraft((d) => {
								const item = items.find((i) => i.id === k);
								return {
									...d,
									item: k,
									rate: Number.isNaN(d.rate) && item ? item.FlatRate : d.rate,
								};
							});
						}}
						options={itemOptions}
						selectedKey={draft.item}
					/>
				</FieldSpan>
				<FieldSpan span={2}>
					<DatePicker
						data-testid={F.date}
						error={fieldText[F.date]}
						isInvalid={invalid(F.date)}
						isRequired
						label="Date Work Completed"
						onChange={(v) => {
							setDraft((d) => {
								const tax =
									!existing && !taxTouched && v
										? (defaultTax(v.toString())?.id ?? null)
										: d.tax;
								return { ...d, date: v, tax };
							});
						}}
						value={draft.date}
					/>
				</FieldSpan>
				<FieldSpan span={2}>
					<NumberField
						data-testid={F.rate}
						error={fieldText[F.rate]}
						formatOptions={CAD}
						isInvalid={invalid(F.rate)}
						isRequired
						label="Rate"
						minValue={0}
						onChange={(v) => set("rate", v)}
						value={draft.rate}
					/>
				</FieldSpan>
				<FieldSpan span={2}>
					<Select
						data-testid={F.rateType}
						isInvalid={invalid(F.rateType)}
						isRequired
						label="Rate Type"
						onChange={(k) => set("rateType", k)}
						options={rateTypes.map((r) => ({ id: r.id, label: r.RateType }))}
						value={draft.rateType}
					/>
				</FieldSpan>
				<FieldSpan span={2}>
					<NumberField
						data-testid={F.qty}
						error={fieldText[F.qty]}
						isInvalid={invalid(F.qty)}
						isRequired
						label="Qty/Hrs"
						minValue={0}
						onChange={(v) => set("qty", v)}
						value={draft.qty}
					/>
				</FieldSpan>
				<FieldSpan span={3}>
					<Select
						data-testid={F.tax}
						description="Defaults to the ticket's tax rate."
						error={noDefaultTax ? msg("MSG_GLOBAL_E16") : undefined}
						isInvalid={invalid(F.tax)}
						isRequired
						label="Tax"
						onChange={(k) => {
							setTaxTouched(true);
							set("tax", k);
						}}
						options={taxOptions}
						value={draft.tax}
					/>
				</FieldSpan>
				<FieldSpan span={3}>
					<Select
						data-testid="select-billing-line-employee"
						label="Employee"
						onChange={(k) => set("employee", k)}
						options={employeeOptions}
						value={draft.employee}
					/>
				</FieldSpan>
				<FieldSpan span={6}>
					<TextField
						data-testid="input-billing-line-comments"
						label="Comments/Notes"
						maxLength={200}
						multiline
						onChange={(v) => set("comments", v)}
						value={draft.comments}
					/>
				</FieldSpan>
				<FieldSpan span={2}>
					<ReadOnlyField label="Sub Total">
						{subTotal === undefined ? "" : formatMoney(subTotal)}
					</ReadOnlyField>
				</FieldSpan>
			</FormSection>
		</FormDialog>
	);
}
