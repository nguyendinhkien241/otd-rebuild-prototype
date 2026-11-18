"use client";

import { useSearchParams } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { useCases } from "@/entities/case";
import { clientTitleName, useClients } from "@/entities/client";
import { useClientTrustTransactions } from "@/entities/client-trust-transaction";
import { useClientTrustTransactionStatuses } from "@/entities/client-trust-transaction-status";
import { useClientTrustTransactionTickets } from "@/entities/client-trust-transaction-tickets";
import { useCosts } from "@/entities/cost";
import { useDepositTrusts } from "@/entities/deposit-trust";
import { type Invoice, useInvoices } from "@/entities/invoice";
import { usePaymentTypes } from "@/entities/payment-type";
import { useProgramSettings } from "@/entities/program-settings";
import { createSnapShot, useSnapShots } from "@/entities/snap-shot";
import { useTickets } from "@/entities/ticket";
import { useTicketBillables } from "@/entities/ticket-billable";
import { formatMoney, localDate } from "@/shared/lib/format";
import { msg } from "@/shared/lib/messages";
import { useSession } from "@/shared/lib/session";
import {
	invoiceTotal,
	ticketOwing,
	ticketPaid,
} from "@/shared/lib/ticket-money";
import { trustBalances } from "@/shared/lib/trust-balance";
import { useDialogParam } from "@/shared/lib/use-dialog-param";
import {
	Badge,
	Button,
	type Column,
	DataField,
	DataTable,
	DateCell,
	DatePicker,
	type DateValue,
	EmptyState,
	type FieldErrorRef,
	FieldSpan,
	FormDialog,
	FormSection,
	MoneyCell,
	Mono,
	ReadOnlyField,
	type Selection,
	toast,
} from "@/shared/ui";

export interface BillingStatementDialogProps {
	/** The ticket the page shows; always selected. */
	ticketId: string;
}

interface TicketRow {
	id: string;
	pot: string;
	fileNumber: number | undefined;
	intake: string;
	owing: number;
}

interface PreviewRow {
	id: string;
	pot: string;
	invoice: Invoice;
	total: number | undefined;
}

interface Preview {
	rows: PreviewRow[];
	fees: number;
	disbursements: number;
	paid: number;
	inTrust: number;
	owing: number;
}

const F = {
	tickets: "tbl-billing-statement-tickets",
	from: "input-billing-statement-from",
	to: "input-billing-statement-to",
} as const;

const cents = (x: number) => Math.round(x * 100) / 100;

/** Account statement of a client (SCR-BIL-05, REQ-BIL-12). Opens with `?dialog=billing-statement[&tickets=<id>,<id>]`;
 *  the ticket of the page and the ids in `tickets` start selected. */
export function BillingStatementDialog({
	ticketId,
}: BillingStatementDialogProps) {
	const dialog = useDialogParam("billing-statement", { clear: ["tickets"] });
	const search = useSearchParams();
	if (!dialog.isOpen) return null;
	const preselected = (search?.get("tickets") ?? "").split(",").filter(Boolean);
	return (
		<StatementBody
			onClose={dialog.close}
			onOpenChange={dialog.onOpenChange}
			preselected={preselected}
			ticketId={ticketId}
		/>
	);
}

function StatementBody({
	ticketId,
	preselected,
	onClose,
	onOpenChange,
}: {
	ticketId: string;
	preselected: string[];
	onClose: () => void;
	onOpenChange: (open: boolean) => void;
}) {
	const userId = useSession()?.id ?? "";
	const tickets = useTickets();
	const cases = useCases();
	const clients = useClients();
	const fees = useTicketBillables();
	const costs = useCosts();
	const invoices = useInvoices();
	const snapshots = useSnapShots();
	const [settings] = useProgramSettings();
	const entries = useClientTrustTransactions();
	const entryTickets = useClientTrustTransactionTickets();
	const statuses = useClientTrustTransactionStatuses();
	const paymentTypes = usePaymentTypes();
	const deposits = useDepositTrusts();

	const ticket = tickets.find((t) => t.id === ticketId);
	const client = clients.find((c) => c.id === ticket?.fkClientID);
	const clientLabel = client
		? client.FirstName
			? `${client.Lastname}, ${client.FirstName}`
			: client.Lastname
		: "";

	const ticketRows: TicketRow[] = useMemo(
		() =>
			tickets
				.filter((t) => t.fkClientID === ticket?.fkClientID && !t.ynDeleted)
				.map((t) => ({
					id: t.id,
					pot: t.POT,
					fileNumber: cases.find((c) => c.id === t.fkTicketFileNumberID)
						?.FileNumber,
					intake: t.Intake,
					owing: ticketOwing(
						fees.filter((l) => l.fkTicketID === t.id && !l.ynDeleted),
						costs.filter((c) => c.fkTicketID === t.id && !c.ynDeleted),
					),
				})),
		[tickets, cases, fees, costs, ticket?.fkClientID],
	);

	const [selected, setSelected] = useState<Set<string>>(() => {
		const ids = new Set([ticketId, ...preselected]);
		return new Set(ticketRows.filter((r) => ids.has(r.id)).map((r) => r.id));
	});
	const [from, setFrom] = useState<DateValue | null>(null);
	const [to, setTo] = useState<DateValue | null>(null);
	const [preview, setPreview] = useState<Preview | null>(null);
	// "View" fills the preview below the fold of the dialog body: bring it into view.
	const previewRef = useRef<HTMLDivElement>(null);
	useEffect(() => {
		if (preview)
			previewRef.current?.scrollIntoView({
				block: "start",
				behavior: "smooth",
			});
	}, [preview]);
	const [errors, setErrors] = useState<FieldErrorRef[]>([]);
	const [toError, setToError] = useState<string | undefined>();

	const invalid = (field: string) => errors.some((e) => e.field === field);

	/** E13 for a missing ticket or date, E31 at "To" when "From" is later (both ends count). */
	const validate = (): boolean => {
		const missing: FieldErrorRef[] = [];
		if (selected.size === 0)
			missing.push({ field: F.tickets, label: "Tickets" });
		if (!from) missing.push({ field: F.from, label: "From" });
		if (!to) missing.push({ field: F.to, label: "To" });
		let toText: string | undefined;
		if (from && to && from.toString() > to.toString()) {
			missing.push({ field: F.to, label: "To" });
			toText = `To ${msg("MSG_GLOBAL_E31")}`;
		}
		setErrors(missing);
		setToError(toText);
		return missing.length === 0;
	};

	const build = (): Preview | null => {
		if (!from || !to) return null;
		const ids = [...selected];
		const f = from.toString();
		const t = to.toString();
		const potOf = new Map(ticketRows.map((r) => [r.id, r.pot]));
		const inPeriod = invoices
			.filter(
				(i) =>
					selected.has(i.fkTicketID) &&
					i.InvoiceDate >= f &&
					i.InvoiceDate <= t,
			)
			.sort(
				(a, b) =>
					a.InvoiceDate.localeCompare(b.InvoiceDate) ||
					a.InvoiceNumber - b.InvoiceNumber,
			);
		const issued = new Set(
			inPeriod.filter((i) => i.Status === "Issued").map((i) => i.id),
		);
		const periodFees = fees.filter(
			(l) =>
				!l.ynDeleted &&
				l.fkInvoiceID !== undefined &&
				issued.has(l.fkInvoiceID),
		);
		const periodCosts = costs.filter(
			(c) =>
				!c.ynDeleted &&
				c.fkInvoiceID !== undefined &&
				issued.has(c.fkInvoiceID),
		);
		const trust = trustBalances({
			entries,
			entryTickets,
			statuses,
			paymentTypes,
			deposits,
			daysChequeClears: settings?.DaysChequeClears ?? 0,
			today: localDate(),
		});
		let paid = 0;
		let owing = 0;
		let inTrust = 0;
		for (const id of ids) {
			const tf = periodFees.filter((l) => l.fkTicketID === id);
			const tc = periodCosts.filter((c) => c.fkTicketID === id);
			paid += ticketPaid(tf, tc);
			owing += ticketOwing(tf, tc);
			inTrust += trust.get(id)?.book ?? 0;
		}
		return {
			rows: inPeriod.map((i) => ({
				id: i.id,
				pot: potOf.get(i.fkTicketID) ?? "",
				invoice: i,
				total: invoiceTotal(i, fees, costs),
			})),
			fees: cents(periodFees.reduce((s, l) => s + (l.Total ?? 0), 0)),
			disbursements: cents(periodCosts.reduce((s, c) => s + c.Amount, 0)),
			paid: cents(paid),
			inTrust: cents(inTrust),
			owing: cents(owing),
		};
	};

	const view = () => {
		if (validate()) setPreview(build());
	};

	const issue = () => {
		if (!validate()) return;
		const now = new Date();
		let fileName = Math.max(0, ...snapshots.map((s) => s.FileName));
		for (const row of ticketRows.filter((r) => selected.has(r.id))) {
			fileName += 1;
			createSnapShot({
				fkTicketID: row.id,
				FileName: fileName,
				FileNameFull: `account-statement-${row.pot.toLowerCase()}.pdf`,
				ReportName: "Account Statement",
				ReportCode: "account-statement",
				DateCreated: localDate(now),
				TimeCreated: `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`,
				ynIsPDF: true,
				ynArchived: false,
				fkUserID: userId,
				ynDeleted: false,
			});
		}
		toast.success(`Statement issued for ${selected.size} ticket(s)`);
		onClose();
	};

	const ticketColumns: Column<TicketRow>[] = [
		{
			id: "offence",
			name: "Offence #",
			width: 136,
			isRowHeader: true,
			render: (r) => <Mono>{r.pot}</Mono>,
		},
		{
			id: "case-file",
			name: "Case File #",
			width: 120,
			render: (r) => (r.fileNumber === undefined ? "" : String(r.fileNumber)),
		},
		{
			id: "intake",
			name: "Intake Date",
			width: 136,
			render: (r) => <DateCell value={r.intake} />,
		},
		{
			id: "balance-owing",
			name: "Balance Owing",
			width: 144,
			align: "right",
			render: (r) => <MoneyCell owing value={r.owing} />,
		},
	];

	const previewColumns: Column<PreviewRow>[] = [
		{
			id: "offence",
			name: "Offence #",
			width: 136,
			render: (r) => <Mono>{r.pot}</Mono>,
		},
		{
			id: "invoice",
			name: "Invoice #",
			width: 112,
			isRowHeader: true,
			render: (r) => <Mono>{r.invoice.InvoiceNumber}</Mono>,
		},
		{
			id: "invoice-date",
			name: "Invoice Date",
			width: 136,
			render: (r) => <DateCell value={r.invoice.InvoiceDate} />,
		},
		{
			id: "status",
			name: "Status",
			render: (r) => (
				<Badge tone={r.invoice.Status === "Void" ? "closed" : "open"}>
					{r.invoice.Status}
				</Badge>
			),
		},
		{
			id: "total",
			name: "Total",
			width: 128,
			align: "right",
			render: (r) => <MoneyCell value={r.total} />,
		},
	];

	return (
		<FormDialog
			errors={errors}
			extraActions={
				<Button
					data-testid="billing-statement-btn-view"
					onPress={view}
					variant="secondary"
				>
					View
				</Button>
			}
			isOpen
			onOpenChange={(open) => {
				if (!open) setErrors([]);
				onOpenChange(open);
			}}
			onSubmit={issue}
			size="lg"
			slug="billing-statement"
			submitLabel="Issue PDF"
			title={`Account Statement${client ? `: ${clientTitleName(client)}` : ""}`}
		>
			<FormSection title="Statement">
				<FieldSpan span={6}>
					<ReadOnlyField label="Client">{clientLabel}</ReadOnlyField>
				</FieldSpan>
				<FieldSpan span={6}>
					<div className="text-caption text-fg-2 mb-1.5 flex items-baseline gap-1 font-medium">
						Tickets
						<span aria-hidden="true" className="text-fg-muted">
							*
						</span>
					</div>
					<DataTable
						aria-label="Tickets"
						columns={ticketColumns}
						data-testid={F.tickets}
						getRowId={(r) => r.id}
						onSelectionChange={(keys: Selection) => {
							setSelected(
								keys === "all"
									? new Set(ticketRows.map((r) => r.id))
									: new Set([...keys].map(String)),
							);
							setPreview(null);
						}}
						rowDataAttrs={(r) => ({
							"data-row": "statement-ticket",
							"data-pot": r.pot,
						})}
						rows={ticketRows}
						selectedKeys={selected}
						selectionMode="multiple"
					/>
				</FieldSpan>
				<FieldSpan span={3}>
					<DatePicker
						data-testid={F.from}
						isInvalid={invalid(F.from)}
						isRequired
						label="From"
						onChange={(v) => {
							setFrom(v);
							setPreview(null);
						}}
						value={from}
					/>
				</FieldSpan>
				<FieldSpan span={3}>
					<DatePicker
						data-testid={F.to}
						error={toError}
						isInvalid={invalid(F.to)}
						isRequired
						label="To"
						onChange={(v) => {
							setTo(v);
							setPreview(null);
						}}
						value={to}
					/>
				</FieldSpan>
			</FormSection>
			{preview ? (
				<div ref={previewRef}>
					<FormSection title="Preview">
						<FieldSpan span={6}>
							<dl
								className="grid grid-cols-3 gap-x-6 gap-y-4"
								data-testid="pnl-billing-statement-totals"
							>
								<DataField label="Fees">{formatMoney(preview.fees)}</DataField>
								<DataField label="Disbursements">
									{formatMoney(preview.disbursements)}
								</DataField>
								<DataField label="Total Fees + Disbursements">
									{formatMoney(cents(preview.fees + preview.disbursements))}
								</DataField>
								<DataField label="Total paid">
									{formatMoney(preview.paid)}
								</DataField>
								<DataField label="Total monies held in trust">
									{formatMoney(preview.inTrust)}
								</DataField>
								<DataField label="Total balance owing">
									{formatMoney(preview.owing)}
								</DataField>
							</dl>
						</FieldSpan>
						<FieldSpan span={6}>
							<DataTable
								aria-label="Preview"
								columns={previewColumns}
								data-testid="tbl-billing-statement-preview"
								empty={
									<EmptyState
										data-testid="billing-statement-preview-empty"
										title="No invoices in this period."
									/>
								}
								getRowId={(r) => r.id}
								rowDataAttrs={(r) => ({
									"data-row": "statement-invoice",
									"data-invoice-number": String(r.invoice.InvoiceNumber),
								})}
								rows={preview.rows}
							/>
						</FieldSpan>
					</FormSection>
				</div>
			) : null}
		</FormDialog>
	);
}
