"use client";

import { parseDate } from "@internationalized/date";
import { useMemo, useState } from "react";
import { useBillingCompanies } from "@/entities/billing-company";
import { useCases } from "@/entities/case";
import { useClients } from "@/entities/client";
import { useCosts } from "@/entities/cost";
import { useCostTypes } from "@/entities/cost-type";
import { type Payment, usePayments } from "@/entities/payment";
import { usePaymentCosts } from "@/entities/payment-cost";
import { usePaymentTypes } from "@/entities/payment-type";
import { useTickets } from "@/entities/ticket";
import { useTicketBillables } from "@/entities/ticket-billable";
import { formatDate, localDate } from "@/shared/lib/format";
import { msg } from "@/shared/lib/messages";
import { useSession } from "@/shared/lib/session";
import { owingByTicket, roundHalfEven } from "@/shared/lib/ticket-money";
import {
	Button,
	type Column,
	DataTable,
	DatePicker,
	type DateValue,
	EmptyState,
	FieldSpan,
	FormSection,
	MoneyCell,
	Mono,
	NoAccess,
	PageBody,
	PageHeader,
	Select,
	toast,
} from "@/shared/ui";

type ReportId =
	| "journal"
	| "by-type"
	| "case-costs"
	| "refunds"
	| "sub-paid"
	| "sub-not-paid";

const REPORTS: { id: ReportId; label: string }[] = [
	{ id: "journal", label: "General Receipts Journal" },
	{ id: "by-type", label: "Receipts by Payment Type" },
	{ id: "case-costs", label: "Receipts for Case Costs" },
	{ id: "refunds", label: "Refunds" },
	{ id: "sub-paid", label: "Sub Fees INCOMING - PAID" },
	{ id: "sub-not-paid", label: "Sub Fees INCOMING - NOT PAID" },
];

type Cell = string | number | undefined;
interface ReportRow {
	id: string;
	/** Group total rows are bold-free text rows with an amount. */
	total?: boolean;
	cells: Record<string, Cell>;
}
type ColumnSpec = { id: string; name: string; width?: number; money?: boolean };

const COLUMNS: Record<ReportId, ColumnSpec[]> = {
	journal: [
		{ id: "date", name: "Date", width: 128 },
		{ id: "receipt", name: "Receipt #", width: 104 },
		{ id: "client", name: "Client" },
		{ id: "offence", name: "Offence #", width: 128 },
		{ id: "type", name: "Type", width: 160 },
		{ id: "paymentType", name: "Payment Type", width: 144 },
		{ id: "source", name: "Source", width: 96 },
		{ id: "amount", name: "Amount", width: 120, money: true },
	],
	"by-type": [
		{ id: "paymentType", name: "Payment Type" },
		{ id: "receipts", name: "Receipts", width: 128 },
		{ id: "amount", name: "Amount", width: 160, money: true },
	],
	"case-costs": [
		{ id: "date", name: "Date", width: 128 },
		{ id: "client", name: "Client" },
		{ id: "offence", name: "Offence #", width: 128 },
		{ id: "cost", name: "Cost Description" },
		{ id: "costType", name: "Cost Type", width: 160 },
		{ id: "amount", name: "Amount", width: 120, money: true },
	],
	refunds: [
		{ id: "date", name: "Date", width: 128 },
		{ id: "client", name: "Client" },
		{ id: "offence", name: "Offence #", width: 128 },
		{ id: "type", name: "Type", width: 160 },
		{ id: "amount", name: "Amount", width: 120, money: true },
	],
	"sub-paid": [
		{ id: "company", name: "Billing Company" },
		{ id: "client", name: "Client" },
		{ id: "caseFile", name: "Case File #", width: 120 },
		{ id: "offence", name: "Offence #", width: 128 },
		{ id: "date", name: "Date", width: 128 },
		{ id: "amount", name: "Amount", width: 120, money: true },
	],
	"sub-not-paid": [
		{ id: "company", name: "Billing Company" },
		{ id: "client", name: "Client" },
		{ id: "caseFile", name: "Case File #", width: 120 },
		{ id: "offence", name: "Offence #", width: 128 },
		{ id: "amount", name: "Balance Owing", width: 144, money: true },
	],
};

const TYPE_LABEL: Record<Payment["RecordType"], string> = {
	"general-receipt": "Receipt",
	refund: "Refund",
	"bad-debt": "Bad Debt",
	"nsf-reversal": "NSF reversal",
	"trust-fee": "Trust fee",
};

function thirtyDaysAgo(): string {
	const d = new Date();
	d.setDate(d.getDate() - 30);
	return localDate(d);
}

/** Six receipt reports with a period (SCR-PAY-05, REQ-PAY-10). ROLE-ADMIN. Opens on the journal of the last 30 days. */
export default function PaymentsReportsPage() {
	const session = useSession();
	const isAdmin = session?.role === "ROLE-ADMIN";
	const payments = usePayments();
	const paymentCosts = usePaymentCosts();
	const costs = useCosts();
	const costTypes = useCostTypes();
	const types = usePaymentTypes();
	const tickets = useTickets();
	const clients = useClients();
	const cases = useCases();
	const companies = useBillingCompanies();
	const fees = useTicketBillables();

	const [report, setReport] = useState<ReportId>("journal");
	const [from, setFrom] = useState<DateValue | null>(() =>
		parseDate(thirtyDaysAgo()),
	);
	const [to, setTo] = useState<DateValue | null>(() => parseDate(localDate()));
	const [fromError, setFromError] = useState<string | undefined>();
	const [toError, setToError] = useState<string | undefined>();
	const [applied, setApplied] = useState<{
		report: ReportId;
		from: string;
		to: string;
	}>(() => ({ report: "journal", from: thirtyDaysAgo(), to: localDate() }));

	const rows = useMemo<ReportRow[]>(() => {
		const ticketById = new Map(tickets.map((t) => [t.id, t]));
		const clientById = new Map(clients.map((c) => [c.id, c]));
		const nameOf = (id: string) => {
			const c = clientById.get(id);
			return c
				? c.FirstName
					? `${c.Lastname}, ${c.FirstName}`
					: c.Lastname
				: "";
		};
		const potOf = (id: string) => ticketById.get(id)?.POT ?? "";
		const typeOf = (id: string | undefined) =>
			types.find((t) => t.id === id)?.Description ?? "";
		const inRange = (d: string) => d >= applied.from && d <= applied.to;
		const money = (n: number) => roundHalfEven(n);
		const company = (clientId: string) =>
			companies.find(
				(c) => c.id === clientById.get(clientId)?.kBillingCompanyID,
			);
		const out: ReportRow[] = [];

		if (applied.report === "journal") {
			const list = payments
				.filter((p) => inRange(p.Date))
				.sort((a, b) => b.Date.localeCompare(a.Date));
			for (const p of list)
				out.push({
					id: p.id,
					cells: {
						date: formatDate(p.Date),
						receipt: p.ReceiptNumber,
						client: nameOf(p.fkClientID),
						offence: potOf(p.fkTicketID),
						type: p.ynVoid
							? `${TYPE_LABEL[p.RecordType]} (Voided)`
							: TYPE_LABEL[p.RecordType],
						paymentType: typeOf(p.fkPaymentTypeID),
						source: p.RecordType === "trust-fee" ? "Trust" : "General",
						amount: p.Amount,
					},
				});
			for (const source of ["General", "Trust"] as const) {
				const total = money(
					list
						.filter(
							(p) =>
								!p.ynVoid &&
								(p.RecordType === "trust-fee" ? "Trust" : "General") === source,
						)
						.reduce((s, p) => s + p.Amount, 0),
				);
				out.push({
					id: `total-${source}`,
					total: true,
					cells: { client: `Total ${source}`, amount: total },
				});
			}
		} else if (applied.report === "by-type") {
			const groups = new Map<string, { count: number; amount: number }>();
			for (const p of payments) {
				if (!inRange(p.Date) || p.ynVoid || !p.fkPaymentTypeID) continue;
				if (p.RecordType !== "general-receipt" && p.RecordType !== "trust-fee")
					continue;
				const key = typeOf(p.fkPaymentTypeID);
				const g = groups.get(key) ?? { count: 0, amount: 0 };
				groups.set(key, { count: g.count + 1, amount: g.amount + p.Amount });
			}
			for (const [key, g] of [...groups].sort((a, b) =>
				a[0].localeCompare(b[0]),
			))
				out.push({
					id: key,
					cells: {
						paymentType: key,
						receipts: g.count,
						amount: money(g.amount),
					},
				});
		} else if (applied.report === "case-costs") {
			for (const pc of paymentCosts) {
				const p = payments.find((x) => x.id === pc.fkPaymentID);
				if (!p || p.ynVoid || !inRange(p.Date)) continue;
				const cost = costs.find((c) => c.id === pc.fkCostID);
				out.push({
					id: pc.id,
					cells: {
						date: formatDate(p.Date),
						client: nameOf(p.fkClientID),
						offence: potOf(p.fkTicketID),
						cost: cost?.Description ?? "",
						costType:
							costTypes.find((t) => t.id === cost?.fkCostTypeID)?.Description ??
							"",
						amount: pc.AmountPaid,
					},
				});
			}
			out.sort((a, b) =>
				String(b.cells.date).localeCompare(String(a.cells.date)),
			);
		} else if (applied.report === "refunds") {
			const list = payments
				.filter((p) => !p.ynVoid && p.Amount < 0 && inRange(p.Date))
				.sort((a, b) => b.Date.localeCompare(a.Date));
			for (const p of list)
				out.push({
					id: p.id,
					cells: {
						date: formatDate(p.Date),
						client: nameOf(p.fkClientID),
						offence: potOf(p.fkTicketID),
						type: TYPE_LABEL[p.RecordType],
						amount: p.Amount,
					},
				});
			for (const type of ["refund", "nsf-reversal"] as const) {
				const group = list.filter((p) => p.RecordType === type);
				if (group.length)
					out.push({
						id: `sub-${type}`,
						total: true,
						cells: {
							client: `Subtotal ${TYPE_LABEL[type]}`,
							amount: money(group.reduce((s, p) => s + p.Amount, 0)),
						},
					});
			}
		} else if (applied.report === "sub-paid") {
			for (const p of payments) {
				if (
					p.RecordType !== "general-receipt" ||
					p.ynVoid ||
					p.ynNSF ||
					!inRange(p.Date)
				)
					continue;
				const co = company(p.fkClientID);
				if (!co) continue;
				const t = ticketById.get(p.fkTicketID);
				out.push({
					id: p.id,
					cells: {
						company: co.CompanyName,
						client: nameOf(p.fkClientID),
						caseFile: cases.find((c) => c.id === t?.fkTicketFileNumberID)
							?.FileNumber,
						offence: t?.POT,
						date: formatDate(p.Date),
						amount: p.Amount,
					},
				});
			}
			out.sort((a, b) =>
				String(a.cells.company).localeCompare(String(b.cells.company)),
			);
		} else {
			const owing = owingByTicket(fees, costs);
			for (const t of tickets) {
				if (t.ynDeleted) continue;
				const co = company(t.fkClientID);
				const due = owing.get(t.id) ?? 0;
				if (!co || due <= 0.004) continue;
				out.push({
					id: t.id,
					cells: {
						company: co.CompanyName,
						client: nameOf(t.fkClientID),
						caseFile: cases.find((c) => c.id === t.fkTicketFileNumberID)
							?.FileNumber,
						offence: t.POT,
						amount: due,
					},
				});
			}
			out.sort((a, b) =>
				String(a.cells.company).localeCompare(String(b.cells.company)),
			);
		}
		return out;
	}, [
		applied,
		payments,
		paymentCosts,
		costs,
		costTypes,
		types,
		tickets,
		clients,
		cases,
		companies,
		fees,
	]);

	const columns: Column<ReportRow>[] = COLUMNS[applied.report].map((c, i) => ({
		id: c.id,
		name: c.name,
		isRowHeader: i === 0,
		width: c.width,
		align: c.money ? "right" : undefined,
		render: (r: ReportRow) => {
			const v = r.cells[c.id];
			if (c.money)
				return <MoneyCell value={typeof v === "number" ? v : undefined} />;
			if (c.id === "receipt" || c.id === "offence" || c.id === "caseFile")
				return v === undefined || v === "" ? null : <Mono>{v}</Mono>;
			if (r.total && v !== undefined)
				return <span className="font-semibold">{v}</span>;
			return v === undefined ? null : String(v);
		},
	}));

	if (!isAdmin)
		return (
			<PageBody data-testid="page-payments-reports">
				<PageHeader className="pt-0" title="Financial Reports" />
				<NoAccess backHref="/payments" backLabel="Back to Payments" />
			</PageBody>
		);

	const reportLabel = REPORTS.find((r) => r.id === report)?.label ?? "";
	/** Both dates are required; "From" after "To" gives MSG_GLOBAL_E31 at "To" and nothing runs. */
	const validate = (): boolean => {
		setFromError(from ? undefined : msg("MSG_GLOBAL_E13"));
		setToError(to ? undefined : msg("MSG_GLOBAL_E13"));
		if (!from || !to) return false;
		if (from.toString() > to.toString()) {
			setToError(`To ${msg("MSG_GLOBAL_E31")}`);
			return false;
		}
		return true;
	};
	const view = () => {
		if (validate() && from && to)
			setApplied({ report, from: from.toString(), to: to.toString() });
	};

	return (
		<PageBody data-testid="page-payments-reports">
			<PageHeader
				breadcrumbs={[
					{ label: "Payments", href: "/payments" },
					{ label: "Financial Reports" },
				]}
				className="pt-0"
				primary={
					<Button
						data-testid="payments-reports-btn-view"
						onPress={view}
						variant="primary"
					>
						View
					</Button>
				}
				secondary={[
					<Button
						data-testid="payments-reports-btn-pdf"
						key="pdf"
						onPress={() =>
							validate() && toast.info(`${reportLabel} PDF opened`)
						}
						variant="secondary"
					>
						PDF
					</Button>,
				]}
				title="Financial Reports"
			/>
			<form
				noValidate
				onSubmit={(e) => {
					e.preventDefault();
					view();
				}}
			>
				<FormSection>
					<FieldSpan span={2}>
						<Select
							data-testid="select-payments-reports-report"
							isRequired
							label="Report"
							onChange={(k) => setReport(String(k) as ReportId)}
							options={REPORTS}
							value={report}
						/>
					</FieldSpan>
					<FieldSpan span={2}>
						<DatePicker
							data-testid="input-payments-reports-from"
							error={fromError}
							isRequired
							label="From"
							onChange={(v) => {
								setFrom(v);
								setFromError(undefined);
								setToError(undefined);
							}}
							value={from}
						/>
					</FieldSpan>
					<FieldSpan span={2}>
						<DatePicker
							data-testid="input-payments-reports-to"
							error={toError}
							isRequired
							label="To"
							onChange={(v) => {
								setTo(v);
								setToError(undefined);
							}}
							value={to}
						/>
					</FieldSpan>
				</FormSection>
			</form>
			<div className="mt-8">
				<DataTable
					aria-label="Result"
					columns={columns}
					data-testid="tbl-payments-reports-result"
					empty={
						<EmptyState
							data-testid="payments-reports-empty"
							title="No records in this period."
						/>
					}
					getRowId={(r) => r.id}
					rowDataAttrs={(r) => ({
						"data-row": "report-line",
						"data-line-id": r.id,
					})}
					rows={rows}
				/>
			</div>
		</PageBody>
	);
}
