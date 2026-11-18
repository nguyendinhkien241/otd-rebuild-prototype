"use client";

import { parseDate } from "@internationalized/date";
import { useState } from "react";
import { useDialogParam } from "@/shared/lib/use-dialog-param";
import {
	Banner,
	Button,
	Checkbox,
	type Column,
	DataTable,
	DateCell,
	DateRangePicker,
	FieldSpan,
	FilterBar,
	FormDialog,
	FormSection,
	HistoryDialog,
	type HistoryRow,
	HistoryTable,
	MoneyCell,
	NoAccess,
	PageHeader,
	ReasonDialog,
	Select,
	TextField,
	toast,
} from "@/shared/ui";
import { KitSection, PatternNote, Specimen } from "./section";

const HISTORY: HistoryRow[] = [
	{
		id: "kit-aud-3",
		date: "2026-11-16T10:42:00",
		user: "Paolo Ricci",
		action: "Voided",
		reason: "Issued to the wrong ticket.",
	},
	{
		id: "kit-aud-2",
		date: "2026-11-12T15:05:00",
		user: "Grace Chen",
		action: "Updated",
		field: "Qty",
		oldValue: "1",
		newValue: "2",
	},
	{
		id: "kit-aud-1",
		date: "2026-11-09T09:51:00",
		user: "Grace Chen",
		action: "Created",
	},
];

interface KitInvoice {
	id: string;
	number: string;
	date: string;
	status: "Issued" | "Void";
	total: number | undefined;
	paid: number;
}

const INVOICES: KitInvoice[] = [
	{
		id: "kit-inv-1",
		number: "10041",
		date: "2026-11-04",
		status: "Issued",
		total: 150.5,
		paid: 0,
	},
	{
		id: "kit-inv-2",
		number: "10046",
		date: "2026-11-09",
		status: "Issued",
		total: 96.05,
		paid: 96.05,
	},
	{
		id: "kit-inv-3",
		number: "10033",
		date: "2026-10-21",
		status: "Void",
		total: undefined,
		paid: 0,
	},
];

const invoiceColumns: Column<KitInvoice>[] = [
	{
		id: "number",
		name: "Invoice #",
		width: 128,
		isRowHeader: true,
		render: (r) => r.number,
	},
	{
		id: "date",
		name: "Invoice Date",
		width: 160,
		render: (r) => <DateCell value={r.date} />,
	},
	{ id: "status", name: "Status", render: (r) => r.status },
	{
		id: "total",
		name: "Total",
		width: 144,
		align: "right",
		render: (r) => <MoneyCell value={r.total} />,
	},
];

const TYPES = [
	{ id: "all", label: "All types" },
	{ id: "receipt", label: "Receipt" },
	{ id: "refund", label: "Refund" },
];
const ACCOUNTS = [
	{ id: "all", label: "All accounts" },
	{ id: "trust-main", label: "OTD Trust - Main" },
	{ id: "trust-card", label: "OTD Trust - Card" },
];

/** Đợt 0 shared parts: ReasonDialog, HistoryTable / HistoryDialog, NoAccess, row menu item dimmed with a reason,
 *  FormDialog with `deleteLabel`, FilterBar. ReasonDialog opens with `/_kit?dialog=kit-reason`. */
export function KitSharedSample() {
	const reason = useDialogParam("kit-reason");
	const [historyOpen, setHistoryOpen] = useState(false);
	const [requestOpen, setRequestOpen] = useState(false);

	return (
		<KitSection
			id="kit-shared"
			note="Shared by every module, so the same action looks and behaves the same everywhere: confirm with a reason, change history, no access, a row action that is not possible now, a renamed Delete, filters above a list."
			title="Shared patterns"
		>
			<div className="grid grid-cols-3 gap-x-10 gap-y-10">
				<Specimen label="ReasonDialog (tone danger, notice) · /_kit?dialog=kit-reason">
					<Button
						data-testid="kit-reason-btn-open"
						onPress={reason.open}
						variant="secondary"
					>
						Void Invoice
					</Button>
				</Specimen>
				<Specimen label="HistoryDialog (read-only, Close)">
					<Button
						data-testid="kit-history-btn-open"
						onPress={() => setHistoryOpen(true)}
						variant="secondary"
					>
						History
					</Button>
				</Specimen>
				<Specimen label="FormDialog with deleteLabel">
					<Button
						data-testid="kit-request-btn-open"
						onPress={() => setRequestOpen(true)}
						variant="secondary"
					>
						Open request
					</Button>
				</Specimen>
			</div>

			<div className="mt-12 grid grid-cols-1 gap-y-12">
				<Specimen label="HistoryTable with rows (Field, Old Value, New Value, Reason shown because a row has them)">
					<div data-testid="pnl-kit-history">
						<HistoryTable data-testid="tbl-kit-history" rows={HISTORY} />
					</div>
				</Specimen>
				<Specimen label="HistoryTable empty (columns empty on every row are hidden)">
					<HistoryTable data-testid="tbl-kit-history-empty" rows={[]} />
				</Specimen>
				<Specimen label="Row menu: Void Invoice dimmed with its reason when the invoice has payments (isDisabled + disabledReason); hidden on a Void invoice (isHidden)">
					<div data-testid="pnl-kit-row-actions">
						<DataTable
							aria-label="Invoices"
							columns={invoiceColumns}
							data-testid="tbl-kit-invoices"
							getRowId={(r) => r.id}
							onRowAction={(r) => toast.info(`Open invoice ${r.number}`)}
							rowActions={[
								{
									id: "view-pdf",
									label: "View PDF",
									onAction: (r) => toast.info(`Opened Invoice ${r.number}`),
								},
								{
									id: "void",
									label: "Void Invoice",
									danger: true,
									isHidden: (r) => r.status === "Void",
									isDisabled: (r) => r.paid > 0,
									disabledReason: () =>
										"An invoice with payments cannot be voided.",
									onAction: reason.open,
								},
								{
									id: "history",
									label: "History",
									onAction: () => setHistoryOpen(true),
								},
							]}
							rowDataAttrs={(r) => ({
								"data-row": "invoice",
								"data-invoice-number": r.number,
							})}
							rows={INVOICES}
						/>
					</div>
				</Specimen>
				<Specimen label="FilterBar: several filters on their own row right above the table">
					<div data-testid="pnl-kit-filter-sample">
						<FilterBar data-testid="pnl-kit-filters">
							<Select
								data-testid="select-kit-filter-type"
								defaultValue="all"
								label="Type"
								options={TYPES}
							/>
							<DateRangePicker
								data-testid="input-kit-filter-date-range"
								defaultValue={{
									start: parseDate("2026-11-01"),
									end: parseDate("2026-11-30"),
								}}
								label="Date Range"
							/>
							<Select
								data-testid="select-kit-filter-account"
								defaultValue="all"
								label="Account"
								options={ACCOUNTS}
							/>
							<Checkbox data-testid="input-kit-filter-shortfalls">
								Shortfalls only
							</Checkbox>
						</FilterBar>
						<DataTable
							aria-label="Invoices (filtered)"
							columns={invoiceColumns}
							data-testid="tbl-kit-filtered"
							getRowId={(r) => r.id}
							rows={INVOICES.slice(0, 2)}
						/>
					</div>
				</Specimen>
				<Specimen label="NoAccess: a page for another role opened by URL (PageHeader with the title only)">
					<div data-testid="pnl-kit-no-access">
						<PatternNote>Sample page</PatternNote>
						<PageHeader className="pt-0" title="Billing Reports" />
						<NoAccess backHref="/" backLabel="Back to Today" />
					</div>
				</Specimen>
			</div>

			<ReasonDialog
				confirmLabel="Void Invoice"
				isOpen={reason.isOpen}
				message="Invoice 10041 goes to Void and its lines go back to Uninvoiced. Its number is not reused."
				notice={
					<Banner data-testid="banner-kit-reason-notice" tone="warning">
						The invoice has a disbursement line. It goes back to Uninvoiced too.
					</Banner>
				}
				onConfirm={() => {
					toast.success("Invoice 10041 voided");
				}}
				onOpenChange={reason.onOpenChange}
				slug="kit-reason"
				title="Void Invoice"
				tone="danger"
			/>
			<HistoryDialog
				isOpen={historyOpen}
				onOpenChange={setHistoryOpen}
				rows={HISTORY}
				slug="kit-history"
				title="Invoice History"
			/>
			<FormDialog
				deleteLabel="Cancel Request"
				isOpen={requestOpen}
				onDelete={() => {
					toast.info("Cancel Request asks for a reason first");
				}}
				onOpenChange={setRequestOpen}
				onSubmit={() => {
					toast.success("Request saved");
					setRequestOpen(false);
				}}
				requiredNote={false}
				size="md"
				slug="kit-request"
				title="Disclosure Request"
			>
				<FormSection>
					<FieldSpan span={6}>
						<TextField
							data-testid="input-kit-request-notes"
							label="Notes"
							multiline
						/>
					</FieldSpan>
				</FormSection>
			</FormDialog>
		</KitSection>
	);
}
