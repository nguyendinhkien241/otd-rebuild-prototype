"use client";

import { useState } from "react";
import { useAgentCompanies } from "@/entities/agent-company";
import { useCases } from "@/entities/case";
import { useClients } from "@/entities/client";
import { useCosts } from "@/entities/cost";
import { useOffices } from "@/entities/office";
import { useProgramSettings } from "@/entities/program-settings";
import { useSubPayments } from "@/entities/sub-payment";
import { useTaxRates } from "@/entities/tax-rate";
import { useTickets } from "@/entities/ticket";
import { useTicketBillables } from "@/entities/ticket-billable";
import {
	buildReport,
	type IncomingRow,
	type PaidRow,
	type ReportKind,
	type ReportResult,
	type TbpRow,
	UNASSIGNED,
} from "@/features/subcontracting-flow";
import { formatDate, formatMoney } from "@/shared/lib/format";
import { msg } from "@/shared/lib/messages";
import { useSession } from "@/shared/lib/session";
import {
	Banner,
	Button,
	type Column,
	DataTable,
	DateCell,
	DatePicker,
	type DateValue,
	EmptyState,
	ErrorSummary,
	type FieldErrorRef,
	FilterBar,
	type Key,
	MoneyCell,
	Mono,
	NoAccess,
	PageBody,
	PageHeader,
	Radio,
	RadioGroup,
	Select,
	toast,
} from "@/shared/ui";

type Direction = "outgoing" | "incoming";

const F_FROM = "input-subcontracting-reports-from";
const F_TO = "input-subcontracting-reports-to";

const TITLE: Record<ReportKind, string> = {
	tbp: "Sub-contract Fees TO BE PAID",
	paid: "Sub-contract Fees PAID",
	incoming: "Incoming Sub-contracted Files",
};

const REPORT_OPTIONS = [
	{ id: "tbp", label: TITLE.tbp },
	{ id: "paid", label: TITLE.paid },
];

function TotalFee({
	value,
	notCapped,
}: {
	value: number | undefined;
	notCapped: boolean;
}) {
	if (value === undefined) return <span />;
	return (
		<span className="flex flex-col items-end leading-tight">
			<MoneyCell value={value} />
			{notCapped ? (
				<span className="text-caption text-fg-muted">Not yet capped</span>
			) : null}
		</span>
	);
}

const tbpColumns: Column<TbpRow>[] = [
	{
		id: "recipient-office",
		name: "Recipient Office",
		width: 232,
		isRowHeader: true,
		render: (r) => r.recipient,
	},
	{
		id: "intake",
		name: "Intake",
		width: 112,
		render: (r) => <DateCell value={r.intake} />,
	},
	{
		id: "client",
		name: "Client",
		width: 148,
		wrap: true,
		render: (r) => r.client,
	},
	{
		id: "pot",
		name: "POT",
		width: 112,
		render: (r) => <Mono>{r.pot}</Mono>,
	},
	{
		id: "total-fee-client",
		name: "Total Fee (Client)",
		width: 152,
		align: "right",
		render: (r) => <TotalFee notCapped={r.notCapped} value={r.totalFee} />,
	},
	{
		id: "sub-contract-amount",
		name: "Sub-contract Amount",
		width: 160,
		align: "right",
		render: (r) => <MoneyCell value={r.subAmount} />,
	},
	{
		id: "base",
		name: "Base",
		width: 88,
		align: "right",
		render: (r) => <MoneyCell value={r.base} />,
	},
	{
		id: "gst",
		name: "GST",
		width: 80,
		align: "right",
		render: (r) => <MoneyCell value={r.gst} />,
	},
	{
		id: "amount-paid",
		name: "Amount Paid",
		width: 104,
		align: "right",
		render: (r) => <MoneyCell value={r.paid} />,
	},
];

const paidColumns: Column<PaidRow>[] = [
	{
		id: "date-paid",
		name: "Date Paid",
		width: 120,
		isRowHeader: true,
		render: (r) => <DateCell value={r.datePaid} />,
	},
	{ id: "paid-to", name: "Paid To", wrap: true, render: (r) => r.paidTo },
	{
		id: "client",
		name: "Client",
		width: 148,
		wrap: true,
		render: (r) => r.client,
	},
	{
		id: "pot",
		name: "POT",
		width: 112,
		render: (r) => <Mono>{r.pot}</Mono>,
	},
	{
		id: "total-fee-client",
		name: "Total Fee (Client)",
		width: 152,
		align: "right",
		render: (r) => <TotalFee notCapped={r.notCapped} value={r.totalFee} />,
	},
	{
		id: "sub-contract-amount",
		name: "Sub-contract Amount",
		width: 160,
		align: "right",
		render: (r) => <MoneyCell value={r.subAmount} />,
	},
	{
		id: "amount-paid",
		name: "Amount Paid",
		width: 120,
		align: "right",
		render: (r) => <MoneyCell value={r.amountPaid} />,
	},
	{
		id: "cheque-number",
		name: "Cheque Number",
		width: 128,
		render: (r) => r.cheque,
	},
];

const incomingColumns: Column<IncomingRow>[] = [
	{
		id: "from-firm",
		name: "From Firm",
		wrap: true,
		isRowHeader: true,
		render: (r) => r.from,
	},
	{
		id: "file",
		name: "File #",
		width: 112,
		render: (r) => <Mono>{r.fileNo}</Mono>,
	},
	{ id: "client", name: "Client", wrap: true, render: (r) => r.client },
	{
		id: "date-opened",
		name: "Date Opened",
		width: 128,
		render: (r) => <DateCell value={r.opened} />,
	},
	{
		id: "total-fee",
		name: "Total Fee",
		width: 128,
		align: "right",
		render: (r) => <MoneyCell value={r.totalFee} />,
	},
	{
		id: "paid",
		name: "Paid",
		width: 128,
		align: "right",
		render: (r) => <MoneyCell value={r.paid} />,
	},
	{
		id: "balance-owing",
		name: "Balance Owing",
		width: 144,
		align: "right",
		render: (r) => <MoneyCell owing value={r.owing} />,
	},
];

/** Sub Fees Reports: Outgoing TO BE PAID and PAID, and Incoming (SCR-SUB-03). Only ROLE-ADMIN. */
export default function SubcontractingReportsPage() {
	const session = useSession();
	const tickets = useTickets();
	const cases = useCases();
	const clients = useClients();
	const companies = useAgentCompanies();
	const offices = useOffices();
	const payments = useSubPayments();
	const fees = useTicketBillables();
	const costs = useCosts();
	const taxRates = useTaxRates();
	const settings = useProgramSettings()[0];

	const [direction, setDirection] = useState<Direction>("outgoing");
	const [report, setReport] = useState<"tbp" | "paid">("tbp");
	const [from, setFrom] = useState<DateValue | null>(null);
	const [to, setTo] = useState<DateValue | null>(null);
	const [agent, setAgent] = useState<string>("all");
	const [office, setOffice] = useState<string>("all");
	const [result, setResult] = useState<ReportResult | null>(null);
	const [shown, setShown] = useState<{
		kind: ReportKind;
		from: string;
		to: string;
	} | null>(null);
	const [summary, setSummary] = useState<{
		title?: string;
		errors: FieldErrorRef[];
	}>({ errors: [] });
	const bad = (field: string) => summary.errors.some((e) => e.field === field);
	const clearBad = () => setSummary({ errors: [] });

	if (session?.role !== "ROLE-ADMIN")
		return (
			<PageBody data-testid="page-subcontracting-reports">
				<PageHeader title="Sub Fees Reports" />
				<NoAccess
					backHref="/subcontracting"
					backLabel="Back to Subcontracting"
				/>
			</PageBody>
		);

	const kind: ReportKind = direction === "incoming" ? "incoming" : report;
	const suffix = (c: { ynIsActive: boolean }) =>
		c.ynIsActive ? "" : " (inactive)";
	const agentOptions = [
		{ id: "all", label: "All" },
		...(kind === "tbp" ? [{ id: UNASSIGNED, label: "Unassigned" }] : []),
		...companies
			.filter((c) => !c.ynDeleted)
			.map((c) => ({ id: c.id, label: `${c.CompanyName}${suffix(c)}` })),
	];
	const officeOptions = [
		{ id: "all", label: "All" },
		...offices
			.filter((o) => !o.ynDeleted)
			.map((o) => ({ id: o.id, label: `${o.OfficeName}${suffix(o)}` })),
	];

	const view = (): boolean => {
		const missing: FieldErrorRef[] = [];
		if (!from) missing.push({ field: F_FROM, label: "From" });
		if (!to) missing.push({ field: F_TO, label: "To" });
		if (missing.length > 0) {
			setSummary({ errors: missing });
			return false;
		}
		if (from && to && from.toString() > to.toString()) {
			setSummary({
				title: `Date range ${msg("MSG_GLOBAL_E31")}`,
				errors: [{ field: F_FROM, label: "From" }],
			});
			return false;
		}
		setSummary({ errors: [] });
		if (!from || !to) return false;
		setResult(
			buildReport(
				{
					tickets,
					cases,
					clients,
					companies,
					payments,
					fees,
					costs,
					taxRates,
					settings,
				},
				{
					kind,
					from: from.toString(),
					to: to.toString(),
					agent: agent === UNASSIGNED && kind !== "tbp" ? "all" : agent,
					office,
				},
			),
		);
		setShown({ kind, from: from.toString(), to: to.toString() });
		return true;
	};

	const onKind = (next: () => void) => {
		next();
		setResult(null);
		setShown(null);
		setAgent("all");
	};

	const heading = shown ? (
		<h2
			className="text-heading text-fg font-semibold"
			data-testid="subcontracting-report-heading"
		>
			{TITLE[shown.kind]}, {formatDate(shown.from)} to {formatDate(shown.to)}
		</h2>
	) : null;

	const rowAttr = (k: string) => (r: { id: string }) => ({
		"data-row": k,
		"data-report-id": r.id,
	});
	const emptyNode = (
		<EmptyState
			data-testid="subcontracting-report-empty"
			title="Nothing to report for this period."
		/>
	);

	return (
		<PageBody data-testid="page-subcontracting-reports">
			<PageHeader
				breadcrumbs={[
					{ label: "Subcontracting", href: "/subcontracting" },
					{ label: "Reports" },
				]}
				className="pt-0"
				title="Sub Fees Reports"
			/>
			{summary.errors.length > 0 ? (
				<div className="mb-4">
					<ErrorSummary
						errors={summary.errors}
						scope="subcontracting-reports"
						title={summary.title}
					/>
				</div>
			) : null}
			<form
				noValidate
				onSubmit={(e) => {
					e.preventDefault();
					view();
				}}
			>
				<FilterBar data-testid="pnl-subcontracting-reports-filters">
					<RadioGroup
						data-testid="input-subcontracting-reports-direction"
						isRequired
						label="Direction"
						onChange={(v) => onKind(() => setDirection(v as Direction))}
						value={direction}
					>
						<Radio
							data-testid="input-subcontracting-reports-direction-outgoing"
							value="outgoing"
						>
							Outgoing
						</Radio>
						<Radio
							data-testid="input-subcontracting-reports-direction-incoming"
							value="incoming"
						>
							Incoming
						</Radio>
					</RadioGroup>
					{direction === "outgoing" ? (
						<Select
							data-testid="select-subcontracting-reports-report"
							isRequired
							label="Report"
							onChange={(k: Key | null) =>
								onKind(() => setReport(k === "paid" ? "paid" : "tbp"))
							}
							options={REPORT_OPTIONS}
							value={report}
						/>
					) : (
						// keeps From and To where they are when Direction changes
						<div aria-hidden="true" />
					)}
					<DatePicker
						data-testid="input-subcontracting-reports-from"
						isInvalid={bad(F_FROM)}
						isRequired
						label="From"
						onChange={(v) => {
							setFrom(v);
							clearBad();
						}}
						value={from}
					/>
					<DatePicker
						data-testid="input-subcontracting-reports-to"
						isInvalid={bad(F_TO)}
						isRequired
						label="To"
						onChange={(v) => {
							setTo(v);
							clearBad();
						}}
						value={to}
					/>
					<Select
						data-testid="select-subcontracting-reports-agent-company"
						label="Agent Company"
						onChange={(k: Key | null) => setAgent(String(k ?? "all"))}
						options={agentOptions}
						value={agent}
					/>
					{direction === "outgoing" ? (
						<Select
							data-testid="select-subcontracting-reports-office"
							label="Office"
							onChange={(k: Key | null) => setOffice(String(k ?? "all"))}
							options={officeOptions}
							value={office}
						/>
					) : null}
				</FilterBar>
				<div className="flex items-center gap-2 pb-6">
					<Button
						data-testid="subcontracting-reports-btn-view"
						onPress={() => view()}
						variant="primary"
					>
						View
					</Button>
					<Button
						data-testid="subcontracting-reports-btn-pdf"
						onPress={() => {
							if (view()) toast.success("PDF generated");
						}}
						variant="secondary"
					>
						PDF
					</Button>
				</div>
			</form>
			{result === null ? (
				<EmptyState
					data-testid="subcontracting-report-initial"
					title="Choose a report and a date range, then press View."
				/>
			) : result.kind === "blocked" ? (
				<Banner data-testid="banner-subcontracting-reports-e16" tone="danger">
					{msg(result.code)}
				</Banner>
			) : (
				<div className="flex flex-col gap-4">
					{heading}
					{result.kind === "tbp" ? (
						<DataTable
							aria-label={TITLE.tbp}
							columns={tbpColumns}
							data-testid="tbl-subcontracting-report"
							empty={emptyNode}
							getRowId={(r) => r.id}
							pageSize={50}
							rowDataAttrs={rowAttr("sub-report-tbp")}
							rows={result.rows}
						/>
					) : result.kind === "paid" ? (
						<DataTable
							aria-label={TITLE.paid}
							columns={paidColumns}
							data-testid="tbl-subcontracting-report"
							empty={emptyNode}
							getRowId={(r) => r.id}
							pageSize={50}
							rowDataAttrs={rowAttr("sub-report-paid")}
							rows={result.rows}
						/>
					) : (
						<DataTable
							aria-label={TITLE.incoming}
							columns={incomingColumns}
							data-testid="tbl-subcontracting-report"
							empty={emptyNode}
							getRowId={(r) => r.id}
							pageSize={50}
							rowDataAttrs={rowAttr("sub-report-incoming")}
							rows={result.rows}
						/>
					)}
					<dl
						className="text-body flex flex-wrap justify-end gap-x-8 gap-y-1 tabular-nums"
						data-testid="pnl-subcontracting-reports-totals"
					>
						{totalsOf(result).map(([label, value]) => (
							<div className="flex gap-2" key={label}>
								<dt className="text-fg-muted">{label}</dt>
								<dd className="text-fg font-medium">{formatMoney(value)}</dd>
							</div>
						))}
					</dl>
				</div>
			)}
		</PageBody>
	);
}

function totalsOf(
	r: Exclude<ReportResult, { kind: "blocked" }>,
): [string, number][] {
	if (r.kind === "tbp")
		return [
			["Total Fee (Client)", r.totals.totalFee],
			["Sub-contract Amount", r.totals.subAmount],
			["Base", r.totals.base],
			["GST", r.totals.gst],
			["Amount Paid", r.totals.paid],
		];
	if (r.kind === "paid") return [["Amount Paid", r.totals.amountPaid]];
	return [
		["Total Fee", r.totals.totalFee],
		["Paid", r.totals.paid],
		["Balance Owing", r.totals.owing],
	];
}
