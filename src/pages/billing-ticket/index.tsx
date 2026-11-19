"use client";

import {
	CircleCheck,
	FileClock,
	FileText,
	HandCoins,
	Plus,
} from "lucide-react";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { useMemo, useState } from "react";
import { historyRows, logAudit, useAuditEntries } from "@/entities/audit-entry";
import { useBillableItems } from "@/entities/billable-item";
import { clientTitleName } from "@/entities/client";
import { type Cost, updateCost } from "@/entities/cost";
import { useCostTypes } from "@/entities/cost-type";
import { createInvoice, type Invoice, updateInvoice } from "@/entities/invoice";
import { issueNumber } from "@/entities/number-sequence";
import { createSnapShot, openSnapshot } from "@/entities/snap-shot";
import {
	type TicketBillable,
	updateTicketBillable,
} from "@/entities/ticket-billable";
import { useUsers } from "@/entities/user";
import { BillingExpenseDialog } from "@/features/billing-expense";
import { BillingLineDialog } from "@/features/billing-line";
import { BillingStatementDialog } from "@/features/billing-statement";
import { formatDate, formatMoney, localDate } from "@/shared/lib/format";
import { MESSAGE_PARTS, msg } from "@/shared/lib/messages";
import { useSession } from "@/shared/lib/session";
import {
	caseIssuedTotal,
	costOwing,
	costPaid,
	feeAmount,
	feeOwing,
	invoiceTotal,
	isBeforeCap,
	isInvoiced,
	planInvoiceIssue,
	ticketOwing,
	ticketPaid,
} from "@/shared/lib/ticket-money";
import { useDialogParam } from "@/shared/lib/use-dialog-param";
import {
	Badge,
	Banner,
	Button,
	Checkbox,
	type Column,
	DataField,
	DataTable,
	DateCell,
	EmptyState,
	HistoryDialog,
	InfoPanel,
	Link,
	MoneyCell,
	Mono,
	PageBody,
	PageHeader,
	type PageHeaderMoreItem,
	ReasonDialog,
	SummaryStrip,
	Tab,
	TabList,
	TabPanel,
	Tabs,
	toast,
} from "@/shared/ui";
import { useTicketBilling } from "@/widgets/billing-core";

type DeleteTarget = {
	kind: "line" | "cost";
	id: string;
	from: "row" | "dialog";
};

interface BlockedLine {
	id: string;
	label: string;
	paid: number;
	writtenOff: number;
}

const ROW_LOCKED =
	"This line is on an issued invoice. Void the invoice to change it.";
const ROW_LOCKED_DELETE = "Void the invoice before deleting this line.";

function BeforeCap({ show }: { show: boolean }) {
	return show ? (
		<span className="text-caption text-fg-muted font-normal">before CAP</span>
	) : null;
}

/** Billing of one ticket (SCR-BIL-01): what is owed, which lines go on the next invoice, the invoices issued. */
export default function BillingTicketPage() {
	const params = useParams<{ id: string }>();
	const ticketId = params?.id ?? "";
	const router = useRouter();
	const search = useSearchParams();
	const session = useSession();
	const isAdmin = session?.role === "ROLE-ADMIN";
	const userId = session?.id ?? "";

	const b = useTicketBilling(ticketId);
	const billableItems = useBillableItems();
	const costTypes = useCostTypes();
	const users = useUsers();
	const auditEntries = useAuditEntries();

	const [tab, setTab] = useState("billing");
	const [selected, setSelected] = useState<Set<string>>(new Set());
	const [deleting, setDeleting] = useState<DeleteTarget | null>(null);
	const [voiding, setVoiding] = useState<Invoice | null>(null);
	const [historyOf, setHistoryOf] = useState<Invoice | null>(null);

	const lineDialog = useDialogParam("billing-line", { clear: ["line"] });
	const expenseDialog = useDialogParam("billing-expense", { clear: ["cost"] });
	const statementDialog = useDialogParam("billing-statement", {
		clear: ["tickets"],
	});

	const itemName = useMemo(
		() => new Map(billableItems.map((i) => [i.id, i.Description])),
		[billableItems],
	);
	const costTypeName = useMemo(
		() => new Map(costTypes.map((c) => [c.id, c.Description])),
		[costTypes],
	);
	const taxName = useMemo(
		() => new Map(b.taxRates.map((t) => [t.id, t.TaxRateName])),
		[b.taxRates],
	);
	const invoiceById = useMemo(
		() => new Map(b.invoices.map((i) => [i.id, i])),
		[b.invoices],
	);

	const { ticket, kase, client, fees, costs, invoices } = b;

	if (!ticket) {
		return (
			<PageBody data-testid="page-billing-ticket">
				<PageHeader
					breadcrumbs={[{ label: "Billing", href: "/billing" }]}
					className="pt-0"
					title="Billing"
				/>
				<EmptyState
					action={
						<Button
							data-testid="billing-ticket-btn-back"
							onPress={() => router.push("/billing")}
							variant="secondary"
						>
							Back to Billing
						</Button>
					}
					data-testid="billing-ticket-not-found"
					title="This ticket was not found."
				/>
			</PageBody>
		);
	}

	const sortedFees = [...fees].sort(
		(x, y) =>
			x.DateCompleted.localeCompare(y.DateCompleted) ||
			x.id.localeCompare(y.id),
	);
	const sortedCosts = [...costs].sort(
		(x, y) =>
			x.DateCostIncurred.localeCompare(y.DateCostIncurred) ||
			x.id.localeCompare(y.id),
	);
	const sortedInvoices = [...invoices].sort(
		(x, y) => y.InvoiceNumber - x.InvoiceNumber,
	);

	// Summary strip (REQ-BIL-09, BR-BIL-17): every figure comes from ticket-money.
	const invoicedAmount =
		fees.filter(isInvoiced).reduce((s, l) => s + feeAmount(l), 0) +
		costs.filter(isInvoiced).reduce((s, c) => s + c.Amount, 0);
	const uninvoicedAmount =
		fees.filter((l) => !isInvoiced(l)).reduce((s, l) => s + feeAmount(l), 0) +
		costs.filter((c) => !isInvoiced(c)).reduce((s, c) => s + c.Amount, 0);
	const owing = ticketOwing(fees, costs);
	const paid = ticketPaid(fees, costs);
	const beforeCap = fees.some(isBeforeCap);

	const mixedTax = (id: string) =>
		b.taxRates.find((t) => t.id === id)?.SystemCode === "mixed";
	const hasMixedTax =
		fees.some((l) => !isInvoiced(l) && mixedTax(l.fkTaxRateID)) ||
		costs.some((c) => !isInvoiced(c) && mixedTax(c.fkTaxRateID));

	const lastInvoice = invoices
		.filter((i) => i.Status === "Issued")
		.map((i) => i.InvoiceDate)
		.sort()
		.at(-1);

	const toggle = (id: string, on: boolean) =>
		setSelected((prev) => {
			const next = new Set(prev);
			if (on) next.add(id);
			else next.delete(id);
			return next;
		});

	const invoiceSelected = () => {
		const plan = planInvoiceIssue({
			ticket,
			fees: fees.filter((l) => selected.has(l.id)),
			costs: costs.filter((c) => selected.has(c.id)),
			capCase: kase ?? { FeeTotal: undefined, ynDisableCappedBilling: true },
			issuedTotal: caseIssuedTotal(b.caseTicketIds, b.allFees, b.allInvoices),
			taxRates: b.taxRates,
			nextInvoiceNumber: () => issueNumber("invoice"),
			userId,
			now: new Date(),
		});
		if (plan.error) {
			toast.error(msg(plan.error));
			return;
		}
		const snap = createSnapShot(plan.snapshot);
		const inv = createInvoice({ ...plan.invoice, fkSnapshotID: snap.id });
		for (const { id, ...cap } of plan.feeUpdates)
			updateTicketBillable(id, { ...cap, fkInvoiceID: inv.id });
		for (const id of plan.costIds) updateCost(id, { fkInvoiceID: inv.id });
		logAudit({
			entity: "Invoice",
			recordId: inv.id,
			action: "Created",
			userId,
		});
		setSelected(new Set());
		toast.success(`Invoice ${plan.invoiceNumber} issued`);
		openSnapshot(snap.id);
	};

	// Void (BR-BIL-11): blocked while a line of the invoice has a net payment or a write-off.
	const blockedLines = (inv: Invoice): BlockedLine[] => [
		...b.allFees
			.filter(
				(l) =>
					l.fkInvoiceID === inv.id &&
					!l.ynDeleted &&
					(l.TotalPaid > 0 || l.WriteOffAmount > 0),
			)
			.map((l) => ({
				id: l.id,
				label: itemName.get(l.fkBillableItemID) ?? "Billing line",
				paid: l.TotalPaid,
				writtenOff: l.WriteOffAmount,
			})),
		...costs
			.filter(
				(c) =>
					c.fkInvoiceID === inv.id && (costPaid(c) > 0 || c.WriteOffAmount > 0),
			)
			.map((c) => ({
				id: c.id,
				label: c.Description,
				paid: costPaid(c),
				writtenOff: c.WriteOffAmount,
			})),
	];
	const blocked = voiding ? blockedLines(voiding) : [];

	const confirmVoid = (reason: string) => {
		if (!voiding || blocked.length > 0) return false;
		const today = localDate();
		updateInvoice(voiding.id, {
			Status: "Void",
			VoidReason: reason,
			VoidDate: today,
			fkVoidUserID: userId,
		});
		for (const l of b.allFees.filter((x) => x.fkInvoiceID === voiding.id))
			updateTicketBillable(l.id, {
				fkInvoiceID: undefined,
				DiscountAmount: undefined,
				TaxReal: undefined,
				Total: undefined,
			});
		for (const c of costs.filter((x) => x.fkInvoiceID === voiding.id))
			updateCost(c.id, { fkInvoiceID: undefined });
		logAudit({
			entity: "Invoice",
			recordId: voiding.id,
			action: "Voided",
			reason,
			userId,
		});
		toast.success(`Invoice ${voiding.InvoiceNumber} voided`);
		return undefined;
	};

	const confirmDelete = (reason: string) => {
		if (!deleting) return false;
		const { kind, id, from } = deleting;
		const record: TicketBillable | Cost | undefined =
			kind === "line"
				? fees.find((l) => l.id === id)
				: costs.find((c) => c.id === id);
		if (!record || isInvoiced(record)) {
			toast.error(msg("MSG_GLOBAL_E07"));
			return false;
		}
		if (from === "dialog")
			(kind === "line" ? lineDialog : expenseDialog).close();
		if (kind === "line") updateTicketBillable(id, { ynDeleted: true });
		else updateCost(id, { ynDeleted: true });
		logAudit({
			entity: kind === "line" ? "TicketBillable" : "Cost",
			recordId: id,
			action: "Soft-deleted",
			reason,
			userId,
		});
		setSelected((prev) => {
			const next = new Set(prev);
			next.delete(id);
			return next;
		});
		toast.success(
			kind === "line" ? "Billing line deleted" : "Disbursement deleted",
		);
		return undefined;
	};

	const deleteSlug = deleting
		? deleting.from === "dialog"
			? deleting.kind === "line"
				? "billing-line-delete"
				: "billing-expense-delete"
			: deleting.kind === "line"
				? "billing-ticket-delete-line"
				: "billing-ticket-delete-cost"
		: "billing-ticket-delete-line";

	const openInvoicePdf = (invoiceId: string | undefined) =>
		openSnapshot(
			invoiceId ? invoiceById.get(invoiceId)?.fkSnapshotID : undefined,
		);

	const invoiceLink = (invoiceId: string | undefined) => {
		const inv = invoiceId ? invoiceById.get(invoiceId) : undefined;
		return inv ? (
			<Link
				data-testid="billing-ticket-link-invoice"
				onPress={() => openSnapshot(inv.fkSnapshotID)}
			>
				<Mono>{inv.InvoiceNumber}</Mono>
			</Link>
		) : null;
	};

	const statusBadge = (l: { fkInvoiceID?: string }) =>
		isInvoiced(l) ? (
			<Badge tone="open">Invoiced</Badge>
		) : (
			<Badge tone="warning">Uninvoiced</Badge>
		);

	const lineColumns: Column<TicketBillable>[] = [
		{
			id: "include",
			name: "Include",
			width: 88,
			render: (l) =>
				isInvoiced(l) ? null : (
					<Checkbox
						aria-label="Include in Invoice"
						data-testid={`input-billing-ticket-include-${l.id}`}
						isSelected={selected.has(l.id)}
						onChange={(on) => toggle(l.id, on)}
					>
						{null}
					</Checkbox>
				),
		},
		{
			id: "date-completed",
			name: "Date Completed",
			width: 128,
			isRowHeader: true,
			render: (l) => <DateCell value={l.DateCompleted} />,
		},
		{
			id: "description",
			name: "Description",
			wrap: true,
			render: (l) =>
				`${itemName.get(l.fkBillableItemID) ?? ""}${l.Comments ? ` · ${l.Comments}` : ""}`,
		},
		{
			id: "rate",
			name: "Rate",
			width: 80,
			align: "right",
			render: (l) => <MoneyCell value={l.Rate} />,
		},
		{
			id: "qty",
			name: "Qty",
			width: 56,
			align: "right",
			render: (l) => String(l.Qty),
		},
		{
			id: "sub-total",
			name: "Sub Total",
			width: 104,
			align: "right",
			render: (l) => <MoneyCell value={l.SubTotal} />,
		},
		{ id: "status", name: "Status", width: 104, render: statusBadge },
		{
			id: "invoice",
			name: "Invoice #",
			width: 88,
			render: (l) => invoiceLink(l.fkInvoiceID),
		},
		{
			id: "balance-owing",
			name: "Balance Owing",
			width: 152,
			align: "right",
			render: (l) => (
				<span className="inline-flex items-baseline justify-end gap-2">
					<BeforeCap show={isBeforeCap(l)} />
					<MoneyCell owing value={feeOwing(l)} />
				</span>
			),
		},
	];

	const costColumns: Column<Cost>[] = [
		{
			id: "include",
			name: "Include",
			width: 88,
			render: (c) =>
				isInvoiced(c) ? null : (
					<Checkbox
						aria-label="Include in Invoice"
						data-testid={`input-billing-ticket-include-${c.id}`}
						isSelected={selected.has(c.id)}
						onChange={(on) => toggle(c.id, on)}
					>
						{null}
					</Checkbox>
				),
		},
		{
			id: "date-incurred",
			name: "Date Incurred",
			width: 144,
			isRowHeader: true,
			render: (c) => <DateCell value={c.DateCostIncurred} />,
		},
		{
			id: "description",
			name: "Description",
			wrap: true,
			render: (c) => c.Description,
		},
		{
			id: "type",
			name: "Type",
			width: 144,
			render: (c) => costTypeName.get(c.fkCostTypeID) ?? "",
		},
		{
			id: "amount",
			name: "Amount",
			width: 120,
			align: "right",
			render: (c) => <MoneyCell value={c.Amount} />,
		},
		{ id: "status", name: "Status", width: 104, render: statusBadge },
		{
			id: "invoice",
			name: "Invoice #",
			width: 96,
			render: (c) => invoiceLink(c.fkInvoiceID),
		},
		{
			id: "balance-owing",
			name: "Balance Owing",
			width: 144,
			align: "right",
			render: (c) => <MoneyCell owing value={costOwing(c)} />,
		},
	];

	const invoiceColumns: Column<Invoice>[] = [
		{
			id: "invoice",
			name: "Invoice #",
			width: 112,
			isRowHeader: true,
			render: (i) => (
				<Link
					data-testid="billing-ticket-link-invoice"
					onPress={() => openSnapshot(i.fkSnapshotID)}
				>
					<Mono>{i.InvoiceNumber}</Mono>
				</Link>
			),
		},
		{
			id: "invoice-date",
			name: "Invoice Date",
			width: 136,
			render: (i) => <DateCell value={i.InvoiceDate} />,
		},
		{
			id: "status",
			name: "Status",
			width: 104,
			render: (i) => (
				<Badge tone={i.Status === "Void" ? "closed" : "open"}>{i.Status}</Badge>
			),
		},
		{
			id: "total",
			name: "Total",
			width: 128,
			align: "right",
			render: (i) => <MoneyCell value={invoiceTotal(i, fees, costs)} />,
		},
	];

	const more: PageHeaderMoreItem[] = [
		{
			id: "statement",
			label: "Statement",
			"data-testid": "billing-ticket-btn-statement",
			onAction: () => statementDialog.open(),
		},
		{
			id: "record-payment",
			label: "Record Payment",
			"data-testid": "billing-ticket-btn-record-payment",
			href: `/payments?dialog=payments-payment&ticket=${ticket.id}&returnTo=/billing/${ticket.id}`,
		},
		{
			id: "open-ticket",
			label: "Open Ticket",
			"data-testid": "billing-ticket-btn-open-ticket",
			href: `/cases/${ticket.fkTicketFileNumberID}?dialog=cases-ticket&ticket=${ticket.id}`,
		},
	];

	const parts = MESSAGE_PARTS.MSG_GLOBAL_E10 ?? [];

	return (
		<PageBody data-testid="page-billing-ticket">
			<PageHeader
				breadcrumbs={[
					{ label: "Billing", href: "/billing" },
					{ label: ticket.POT },
				]}
				className="pt-0"
				meta={kase ? `Case File # ${kase.FileNumber}` : undefined}
				more={more}
				moreTestId="billing-ticket-btn-more"
				primary={
					<Button
						data-testid="billing-ticket-btn-invoice-selected"
						onPress={invoiceSelected}
						variant="primary"
					>
						Invoice Selected
					</Button>
				}
				secondary={[
					<Button
						data-testid="billing-ticket-btn-add-billing"
						key="add-billing"
						onPress={lineDialog.open}
						variant="secondary"
					>
						<Plus aria-hidden="true" className="-ml-1 size-4" strokeWidth={2} />
						Add Billing
					</Button>,
					<Button
						data-testid="billing-ticket-btn-add-disbursement"
						key="add-disbursement"
						onPress={expenseDialog.open}
						variant="secondary"
					>
						<Plus aria-hidden="true" className="-ml-1 size-4" strokeWidth={2} />
						Add Disbursement
					</Button>,
				]}
				title={
					<>
						<Mono>{ticket.POT}</Mono>
						<span className="text-fg-2 ml-3 font-normal">
							{clientTitleName(client)}
						</span>
					</>
				}
			/>
			<div className="flex flex-col gap-6">
				{hasMixedTax ? (
					<Banner data-testid="banner-billing-ticket-mixed-tax" tone="warning">
						{msg("MSG_BIL_E07")}
					</Banner>
				) : null}
				<SummaryStrip
					data-testid="pnl-billing-ticket-summary"
					items={[
						{
							id: "invoiced",
							label: "Invoiced",
							icon: <FileText />,
							value: formatMoney(invoicedAmount),
						},
						{
							id: "uninvoiced",
							label: "Uninvoiced",
							icon: <FileClock />,
							value: formatMoney(uninvoicedAmount),
							hint: beforeCap ? "Before the CAP discount" : undefined,
						},
						{
							id: "paid",
							label: "Paid",
							icon: <CircleCheck />,
							value: formatMoney(paid),
						},
						{
							id: "balance-owing",
							label: "Balance Owing",
							icon: <HandCoins />,
							value: formatMoney(owing),
							tone: owing > 0 ? "danger" : "neutral",
						},
					]}
				/>
				<InfoPanel
					aria-label="Ticket details"
					data-testid="pnl-billing-ticket-details"
					groups={[
						{
							id: "ticket",
							title: "Ticket",
							children: (
								<>
									<DataField label="Offence #">
										<Mono>{ticket.POT}</Mono>
									</DataField>
									<DataField label="Intake Date">
										{formatDate(ticket.Intake)}
									</DataField>
									<DataField label="Tax">
										{taxName.get(ticket.fkTaxRateID)}
									</DataField>
								</>
							),
						},
						{
							id: "case",
							title: "Case",
							children: (
								<>
									<DataField label="Case File #">
										{kase ? (
											<Link
												data-testid="billing-ticket-link-case"
												href={`/cases/${kase.id}`}
											>
												<Mono>{kase.FileNumber}</Mono>
											</Link>
										) : null}
									</DataField>
									<DataField label="Client">
										{client ? (
											<Link
												data-testid="billing-ticket-link-client"
												href={`/clients/${client.id}`}
											>
												{clientTitleName(client)}
											</Link>
										) : null}
									</DataField>
									<DataField label="Total Fee">
										{formatMoney(kase?.FeeTotal)}
									</DataField>
									<DataField label="Capped billing">
										{kase ? (kase.ynDisableCappedBilling ? "Off" : "On") : null}
									</DataField>
								</>
							),
						},
						{
							id: "billing",
							title: "Billing",
							children: (
								<>
									<DataField label="Invoices">
										{String(invoices.length)}
									</DataField>
									<DataField label="Last Invoice Date">
										{formatDate(lastInvoice)}
									</DataField>
								</>
							),
						},
					]}
				/>
				<Tabs
					data-testid="billing-ticket-tabs"
					onSelectionChange={(k) => setTab(String(k))}
					selectedKey={tab}
					variant="card"
				>
					<TabList aria-label="Billing sections">
						<Tab
							count={fees.length}
							data-testid="billing-ticket-tab-billing"
							id="billing"
						>
							Billing
						</Tab>
						<Tab
							count={costs.length}
							data-testid="billing-ticket-tab-disbursements"
							id="disbursements"
						>
							Disbursements
						</Tab>
						<Tab
							count={invoices.length}
							data-testid="billing-ticket-tab-invoices"
							id="invoices"
						>
							Invoices
						</Tab>
					</TabList>
					<TabPanel id="billing">
						<DataTable
							aria-label="Billing"
							columns={lineColumns}
							data-testid="tbl-billing-ticket-lines"
							dependencies={[selected, itemName, invoiceById]}
							empty={
								<EmptyState
									data-testid="billing-ticket-lines-empty"
									title="No billing lines yet."
								/>
							}
							getRowId={(l) => l.id}
							onRowAction={(l) =>
								isInvoiced(l)
									? toast.error(msg("MSG_GLOBAL_E07"))
									: lineDialog.openWith({ line: l.id })
							}
							rowActions={[
								{
									id: "edit",
									label: "Edit",
									"data-testid": "billing-ticket-btn-edit",
									isDisabled: isInvoiced,
									disabledReason: () => ROW_LOCKED,
									onAction: (l) => lineDialog.openWith({ line: l.id }),
								},
								{
									id: "delete",
									label: "Delete",
									danger: true,
									"data-testid": "billing-ticket-btn-delete",
									isHidden: () => !isAdmin,
									isDisabled: isInvoiced,
									disabledReason: () => ROW_LOCKED_DELETE,
									onAction: (l) =>
										setDeleting({ kind: "line", id: l.id, from: "row" }),
								},
								{
									id: "open-invoice",
									label: "Open Invoice PDF",
									"data-testid": "billing-ticket-btn-open-invoice",
									isHidden: (l) => !isInvoiced(l),
									onAction: (l) => openInvoicePdf(l.fkInvoiceID),
								},
							]}
							rowDataAttrs={(l) => ({
								"data-row": "billing-line",
								"data-line-id": l.id,
							})}
							rows={sortedFees}
						/>
					</TabPanel>
					<TabPanel id="disbursements">
						<DataTable
							aria-label="Disbursements"
							columns={costColumns}
							data-testid="tbl-billing-ticket-costs"
							dependencies={[selected, costTypeName, invoiceById]}
							empty={
								<EmptyState
									data-testid="billing-ticket-costs-empty"
									title="No disbursements yet."
								/>
							}
							getRowId={(c) => c.id}
							onRowAction={(c) =>
								isInvoiced(c)
									? toast.error(msg("MSG_GLOBAL_E07"))
									: expenseDialog.openWith({ cost: c.id })
							}
							rowActions={[
								{
									id: "edit",
									label: "Edit",
									"data-testid": "billing-ticket-btn-edit",
									isDisabled: isInvoiced,
									disabledReason: () => ROW_LOCKED,
									onAction: (c) => expenseDialog.openWith({ cost: c.id }),
								},
								{
									id: "delete",
									label: "Delete",
									danger: true,
									"data-testid": "billing-ticket-btn-delete",
									isHidden: () => !isAdmin,
									isDisabled: isInvoiced,
									disabledReason: () => ROW_LOCKED_DELETE,
									onAction: (c) =>
										setDeleting({ kind: "cost", id: c.id, from: "row" }),
								},
								{
									id: "open-invoice",
									label: "Open Invoice PDF",
									"data-testid": "billing-ticket-btn-open-invoice",
									isHidden: (c) => !isInvoiced(c),
									onAction: (c) => openInvoicePdf(c.fkInvoiceID),
								},
							]}
							rowDataAttrs={(c) => ({
								"data-row": "billing-cost",
								"data-cost-id": c.id,
							})}
							rows={sortedCosts}
						/>
					</TabPanel>
					<TabPanel id="invoices">
						<DataTable
							aria-label="Invoices"
							columns={invoiceColumns}
							data-testid="tbl-billing-ticket-invoices"
							dependencies={[costs, b.allFees]}
							empty={
								<EmptyState
									data-testid="billing-ticket-invoices-empty"
									title="No invoices yet."
								/>
							}
							getRowId={(i) => i.id}
							rowActions={[
								{
									id: "view-pdf",
									label: "View PDF",
									"data-testid": "billing-ticket-btn-view-pdf",
									onAction: (i) => openSnapshot(i.fkSnapshotID),
								},
								{
									id: "void-invoice",
									label: "Void Invoice",
									danger: true,
									"data-testid": "billing-ticket-btn-void-invoice",
									isHidden: () => !isAdmin,
									isDisabled: (i) =>
										i.Status === "Void" || blockedLines(i).length > 0,
									disabledReason: (i) =>
										i.Status === "Void"
											? "This invoice is already void."
											: `${(MESSAGE_PARTS.MSG_GLOBAL_E10?.[0] ?? "").replace(/:$/, "")}: ${blockedLines(i).length} line(s).`,
									onAction: (i) => setVoiding(i),
								},
								{
									id: "history",
									label: "History",
									"data-testid": "billing-ticket-btn-history",
									isHidden: () => !isAdmin,
									onAction: (i) => setHistoryOf(i),
								},
							]}
							rowDataAttrs={(i) => ({
								"data-row": "invoice",
								"data-invoice-number": String(i.InvoiceNumber),
							})}
							rows={sortedInvoices}
						/>
					</TabPanel>
				</Tabs>
			</div>

			<BillingLineDialog
				lineId={search?.get("line") ?? undefined}
				onRequestDelete={(id) =>
					setDeleting({ kind: "line", id, from: "dialog" })
				}
				ticketId={ticket.id}
			/>
			<BillingExpenseDialog
				costId={search?.get("cost") ?? undefined}
				onRequestDelete={(id) =>
					setDeleting({ kind: "cost", id, from: "dialog" })
				}
				ticketId={ticket.id}
			/>
			<BillingStatementDialog ticketId={ticket.id} />

			<ReasonDialog
				confirmLabel="Delete"
				isOpen={deleting !== null}
				onConfirm={confirmDelete}
				onOpenChange={(open) => {
					if (!open) setDeleting(null);
				}}
				slug={deleteSlug}
				title={
					deleting?.kind === "cost" ? "Delete Disbursement" : "Delete Billing"
				}
				tone="danger"
			/>
			<ReasonDialog
				confirmLabel="Void Invoice"
				isOpen={voiding !== null}
				message="The billing lines and disbursements on this invoice go back to Uninvoiced."
				notice={
					blocked.length > 0 ? (
						<Banner
							data-testid="banner-billing-ticket-void-blocked"
							tone="warning"
						>
							{parts[0]}
							<ul className="mt-2 list-disc pl-5">
								{blocked.map((l) => (
									<li key={l.id}>
										{l.label}: paid {formatMoney(l.paid)}, written off{" "}
										{formatMoney(l.writtenOff)}
									</li>
								))}
							</ul>
						</Banner>
					) : undefined
				}
				onConfirm={confirmVoid}
				onOpenChange={(open) => {
					if (!open) setVoiding(null);
				}}
				slug="billing-ticket-void"
				title={
					voiding ? `Void Invoice ${voiding.InvoiceNumber}` : "Void Invoice"
				}
				tone="danger"
			/>
			<HistoryDialog
				isOpen={historyOf !== null}
				onOpenChange={(open) => {
					if (!open) setHistoryOf(null);
				}}
				rows={historyRows(auditEntries, {
					entity: "Invoice",
					recordIds: historyOf ? [historyOf.id] : [],
					userName: (id) => users.find((u) => u.id === id)?.FullName ?? "",
				})}
				slug="billing-ticket-history"
				title="Invoice History"
			/>
		</PageBody>
	);
}
