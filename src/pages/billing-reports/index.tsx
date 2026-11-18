"use client";

import { useMemo, useState } from "react";
import { useAgentCompanies } from "@/entities/agent-company";
import { useBillingCompanies } from "@/entities/billing-company";
import { useCases } from "@/entities/case";
import { useClients } from "@/entities/client";
import { useClientTrustTransactions } from "@/entities/client-trust-transaction";
import { useClientTrustTransactionStatuses } from "@/entities/client-trust-transaction-status";
import { useClientTrustTransactionTickets } from "@/entities/client-trust-transaction-tickets";
import { useCosts } from "@/entities/cost";
import { useCourts } from "@/entities/court";
import { useDepositTrusts } from "@/entities/deposit-trust";
import { useDispositions } from "@/entities/disposition";
import { useOffenseSections } from "@/entities/offense-section";
import { useOffenseWordings } from "@/entities/offense-wording";
import { usePaymentTypes } from "@/entities/payment-type";
import { useProgramSettings } from "@/entities/program-settings";
import { useSources } from "@/entities/source";
import { useTickets } from "@/entities/ticket";
import { useTicketBillables } from "@/entities/ticket-billable";
import { localDate } from "@/shared/lib/format";
import { msg } from "@/shared/lib/messages";
import { useSession } from "@/shared/lib/session";
import {
	isInvoiced,
	ticketFee,
	ticketOwing,
	ticketPaid,
} from "@/shared/lib/ticket-money";
import { trustBalances } from "@/shared/lib/trust-balance";
import {
	Button,
	type Column,
	DataTable,
	DateCell,
	DatePicker,
	type DateValue,
	EmptyState,
	FieldSpan,
	FilterBar,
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
import { clientName } from "@/widgets/billing-core";

type ReportId = "balance-owing" | "source" | "not-repeat" | "company-cases";
type Mode = "all" | "invoiced";
type DateType = "court" | "intake" | "offence" | "retained";

const REPORTS: { id: ReportId; label: string }[] = [
	{ id: "balance-owing", label: "Balance Owing" },
	{ id: "source", label: "New Clients/Fees (Source Report)" },
	{ id: "not-repeat", label: "New Clients/Fees (Not Repeat)" },
	{ id: "company-cases", label: "Company Cases Report" },
];

const DATE_TYPES: { id: DateType; label: string }[] = [
	{ id: "court", label: "Court" },
	{ id: "intake", label: "Intake" },
	{ id: "offence", label: "Offence" },
	{ id: "retained", label: "Retained" },
];

interface Params {
	report: ReportId;
	mode: Mode;
	dateType: DateType;
	from: string | undefined;
	to: string | undefined;
	sourceCompany: string;
	billingCompany: string;
}

const DEFAULTS: Params = {
	report: "balance-owing",
	mode: "all",
	dateType: "intake",
	from: undefined,
	to: undefined,
	sourceCompany: "all",
	billingCompany: "all",
};

/** One result row; each report fills the fields its columns read. */
interface ReportRow {
	id: string;
	client: string;
	caseFile?: number;
	date?: string;
	totalFee?: number;
	totalPaid?: number;
	owing?: number;
	inTrust?: number;
	hasUnavailable?: boolean;
	billingCompany?: string;
	sourceCompany?: string;
	source?: string;
	offence?: string;
	section?: string;
	wording?: string;
	court?: string;
	disposition?: string;
}

const money = (value: number | undefined, owing = false) => (
	<MoneyCell owing={owing} value={value} />
);

const COLUMNS: Record<ReportId, (dateLabel: string) => Column<ReportRow>[]> = {
	"balance-owing": (dateLabel) => [
		{
			id: "client",
			name: "Client",
			isRowHeader: true,
			render: (r) => r.client,
		},
		{
			id: "case-file",
			name: "Case File #",
			width: 112,
			render: (r) => (r.caseFile === undefined ? "" : String(r.caseFile)),
		},
		{
			id: "date",
			name: dateLabel,
			width: 128,
			render: (r) => <DateCell value={r.date} />,
		},
		{
			id: "total-fee",
			name: "Total Fee",
			width: 104,
			align: "right",
			render: (r) => money(r.totalFee),
		},
		{
			id: "total-paid",
			name: "Total Paid",
			width: 104,
			align: "right",
			render: (r) => money(r.totalPaid),
		},
		{
			id: "balance-owing",
			name: "Balance Owing",
			width: 128,
			align: "right",
			render: (r) => money(r.owing, true),
		},
		{
			id: "in-trust",
			name: "In Trust",
			width: 104,
			align: "right",
			render: (r) => (
				<span className="inline-flex items-baseline gap-0.5">
					{money(r.inTrust)}
					{r.hasUnavailable ? <span aria-hidden="true">*</span> : null}
				</span>
			),
		},
		{
			id: "billing-company",
			name: "Billing Company",
			width: 136,
			render: (r) => r.billingCompany ?? "",
		},
		{
			id: "source-company",
			name: "Source Company",
			width: 136,
			render: (r) => r.sourceCompany ?? "",
		},
	],
	source: () => SOURCE_COLUMNS,
	"not-repeat": () => SOURCE_COLUMNS,
	"company-cases": () => [
		{
			id: "billing-company",
			name: "Billing Company",
			width: 160,
			render: (r) => r.billingCompany ?? "",
		},
		{ id: "name", name: "Name", isRowHeader: true, render: (r) => r.client },
		{
			id: "file",
			name: "File #",
			width: 88,
			render: (r) => (r.caseFile === undefined ? "" : String(r.caseFile)),
		},
		{
			id: "off",
			name: "Off #",
			width: 128,
			render: (r) => <Mono>{r.offence ?? ""}</Mono>,
		},
		{ id: "sect", name: "Sect", width: 88, render: (r) => r.section ?? "" },
		{
			id: "wording",
			name: "Offense Wording",
			wrap: true,
			render: (r) => r.wording ?? "",
		},
		{ id: "court", name: "Court", width: 160, render: (r) => r.court ?? "" },
		{
			id: "ct-date",
			name: "Ct Date",
			width: 120,
			render: (r) => <DateCell value={r.date} />,
		},
		{
			id: "disposition",
			name: "Disposition",
			width: 136,
			render: (r) => r.disposition ?? "",
		},
		{
			id: "balance",
			name: "Balance",
			width: 112,
			align: "right",
			render: (r) => money(r.owing, true),
		},
	],
};

const SOURCE_COLUMNS: Column<ReportRow>[] = [
	{ id: "client", name: "Client", isRowHeader: true, render: (r) => r.client },
	{
		id: "intake-date",
		name: "Intake Date",
		width: 136,
		render: (r) => <DateCell value={r.date} />,
	},
	{ id: "source", name: "Source", width: 176, render: (r) => r.source ?? "" },
	{
		id: "total-fee",
		name: "Total Fee",
		width: 128,
		align: "right",
		render: (r) => money(r.totalFee),
	},
	{
		id: "total-paid",
		name: "Total Paid",
		width: 128,
		align: "right",
		render: (r) => money(r.totalPaid),
	},
	{
		id: "balance-owing",
		name: "Balance Owing",
		width: 144,
		align: "right",
		render: (r) => money(r.owing, true),
	},
];

/** Balance-owing list and client reports (SCR-BIL-04, REQ-BIL-13, REQ-BIL-16). ROLE-ADMIN only. */
export default function BillingReportsPage() {
	const isAdmin = useSession()?.role === "ROLE-ADMIN";
	const tickets = useTickets();
	const cases = useCases();
	const clients = useClients();
	const fees = useTicketBillables();
	const costs = useCosts();
	const sources = useSources();
	const agentCompanies = useAgentCompanies();
	const billingCompanies = useBillingCompanies();
	const sections = useOffenseSections();
	const wordings = useOffenseWordings();
	const courts = useCourts();
	const dispositions = useDispositions();
	const [settings] = useProgramSettings();
	const entries = useClientTrustTransactions();
	const entryTickets = useClientTrustTransactionTickets();
	const statuses = useClientTrustTransactionStatuses();
	const paymentTypes = usePaymentTypes();
	const deposits = useDepositTrusts();

	const [draft, setDraft] = useState<Params>(DEFAULTS);
	const [from, setFrom] = useState<DateValue | null>(null);
	const [to, setTo] = useState<DateValue | null>(null);
	const [toError, setToError] = useState<string | undefined>();
	// Opening the page runs the default report so the table has data.
	const [applied, setApplied] = useState<Params>(DEFAULTS);

	const rows = useMemo(() => {
		const p = applied;
		const trust = trustBalances({
			entries,
			entryTickets,
			statuses,
			paymentTypes,
			deposits,
			daysChequeClears: settings?.DaysChequeClears ?? 0,
			today: localDate(),
		});
		const clientById = new Map(clients.map((c) => [c.id, c]));
		const caseById = new Map(cases.map((c) => [c.id, c]));
		const billingName = new Map(
			billingCompanies.map((b) => [b.id, b.CompanyName]),
		);
		const agentName = new Map(agentCompanies.map((a) => [a.id, a.CompanyName]));
		const sourceById = new Map(sources.map((s) => [s.id, s]));
		const inRange = (d: string | undefined) => {
			if (!p.from && !p.to) return true;
			if (!d) return false;
			return (!p.from || d >= p.from) && (!p.to || d <= p.to);
		};

		const out: ReportRow[] = [];
		for (const t of tickets) {
			if (t.ynDeleted) continue;
			const kase = caseById.get(t.fkTicketFileNumberID);
			const client = clientById.get(t.fkClientID);
			let tf = fees.filter((l) => l.fkTicketID === t.id && !l.ynDeleted);
			let tc = costs.filter((c) => c.fkTicketID === t.id && !c.ynDeleted);
			const base: ReportRow = {
				id: t.id,
				client: clientName(client),
				caseFile: kase?.FileNumber,
			};

			if (p.report === "balance-owing") {
				if (p.mode === "invoiced") {
					tf = tf.filter(isInvoiced);
					tc = tc.filter(isInvoiced);
				}
				const date =
					p.dateType === "court"
						? kase?.["1stApp"]
						: p.dateType === "intake"
							? t.Intake
							: p.dateType === "offence"
								? kase?.TicketDate
								: kase?.dtDateRetained;
				if (!inRange(date)) continue;
				if (
					p.sourceCompany !== "all" &&
					client?.fkCompanyID !== p.sourceCompany
				)
					continue;
				if (
					p.billingCompany !== "all" &&
					client?.kBillingCompanyID !== p.billingCompany
				)
					continue;
				const owing = ticketOwing(tf, tc);
				if (owing <= 0) continue;
				const bal = trust.get(t.id);
				out.push({
					...base,
					date,
					totalFee: ticketFee(tf, tc),
					totalPaid: ticketPaid(tf, tc),
					owing,
					inTrust: bal?.book ?? 0,
					hasUnavailable: bal?.hasUnavailable,
					billingCompany: client?.kBillingCompanyID
						? billingName.get(client.kBillingCompanyID)
						: undefined,
					sourceCompany: client?.fkCompanyID
						? agentName.get(client.fkCompanyID)
						: undefined,
				});
			} else if (p.report === "company-cases") {
				if (!client?.kBillingCompanyID) continue;
				out.push({
					...base,
					billingCompany: billingName.get(client.kBillingCompanyID),
					offence: t.POT,
					section: sections.find((s) => s.id === t.fkOffenseSectionID)
						?.SectionNumber,
					wording: wordings.find((w) => w.id === t.fkOffenseWordingID)
						?.Description,
					court: courts.find((c) => c.id === kase?.fkCourtID)?.CourtName,
					date: kase?.["1stApp"],
					disposition: t.Disposition
						? (dispositions.find((d) => d.id === t.Disposition)?.Description ??
							t.Disposition)
						: undefined,
					owing: ticketOwing(tf, tc),
				});
			} else {
				if (!inRange(t.Intake)) continue;
				const source = t.fkSourceID ? sourceById.get(t.fkSourceID) : undefined;
				if (p.report === "not-repeat" && source?.SystemCode === "repeat")
					continue;
				out.push({
					...base,
					date: t.Intake,
					source: source?.Source,
					totalFee: ticketFee(tf, tc),
					totalPaid: ticketPaid(tf, tc),
					owing: ticketOwing(tf, tc),
				});
			}
		}
		if (p.report === "company-cases")
			out.sort(
				(a, b) =>
					(a.billingCompany ?? "").localeCompare(b.billingCompany ?? "") ||
					a.client.localeCompare(b.client),
			);
		else out.sort((a, b) => a.client.localeCompare(b.client));
		return out;
	}, [
		applied,
		tickets,
		cases,
		clients,
		fees,
		costs,
		sources,
		agentCompanies,
		billingCompanies,
		sections,
		wordings,
		courts,
		dispositions,
		settings,
		entries,
		entryTickets,
		statuses,
		paymentTypes,
		deposits,
	]);

	if (!isAdmin)
		return (
			<PageBody data-testid="page-billing-reports">
				<PageHeader className="pt-0" title="Billing Reports" />
				<NoAccess backHref="/billing" backLabel="Back to Billing" />
			</PageBody>
		);

	const set = <K extends keyof Params>(key: K, value: Params[K]) =>
		setDraft((d) => ({ ...d, [key]: value }));

	/** "From" after "To" gives MSG_GLOBAL_E31 at "To" and nothing runs (both ends count). */
	const validate = (): boolean => {
		if (
			draft.report !== "company-cases" &&
			from &&
			to &&
			from.toString() > to.toString()
		) {
			setToError(`To ${msg("MSG_GLOBAL_E31")}`);
			return false;
		}
		setToError(undefined);
		return true;
	};
	const current = (): Params => ({
		...draft,
		from: draft.report === "company-cases" ? undefined : from?.toString(),
		to: draft.report === "company-cases" ? undefined : to?.toString(),
	});
	const reportLabel = REPORTS.find((r) => r.id === draft.report)?.label ?? "";
	const appliedDateLabel =
		DATE_TYPES.find((d) => d.id === applied.dateType)?.label ?? "Date";
	const isBalance = draft.report === "balance-owing";
	const hasPeriod = draft.report !== "company-cases";
	const columns = COLUMNS[applied.report](`${appliedDateLabel} Date`);

	return (
		<PageBody data-testid="page-billing-reports">
			<PageHeader
				breadcrumbs={[
					{ label: "Billing", href: "/billing" },
					{ label: "Reports" },
				]}
				className="pt-0"
				primary={
					<Button
						data-testid="billing-reports-btn-view"
						onPress={() => validate() && setApplied(current())}
						variant="primary"
					>
						View
					</Button>
				}
				secondary={[
					<Button
						data-testid="billing-reports-btn-pdf"
						key="pdf"
						onPress={() =>
							validate() && toast.info(`${reportLabel} PDF opened`)
						}
						variant="secondary"
					>
						PDF
					</Button>,
				]}
				title="Billing Reports"
			/>
			<form
				noValidate
				onSubmit={(e) => {
					e.preventDefault();
					if (validate()) setApplied(current());
				}}
			>
				<FilterBar data-testid="pnl-billing-reports-filters">
					<FieldSpan span={3}>
						<Select
							data-testid="select-billing-reports-report"
							isRequired
							label="Report"
							onChange={(k) => set("report", String(k) as ReportId)}
							options={REPORTS}
							value={draft.report}
						/>
					</FieldSpan>
					{isBalance ? (
						<div className="w-auto! min-w-0">
							<RadioGroup
								data-testid="input-billing-reports-mode"
								isRequired
								label="Mode"
								onChange={(v) => set("mode", v as Mode)}
								value={draft.mode}
							>
								<Radio
									data-testid="input-billing-reports-mode-all-balances-owing"
									value="all"
								>
									All Balances Owing
								</Radio>
								<Radio
									data-testid="input-billing-reports-mode-invoiced-items"
									value="invoiced"
								>
									Invoiced Items
								</Radio>
							</RadioGroup>
						</div>
					) : null}
					{isBalance ? (
						<FieldSpan span={2}>
							<Select
								data-testid="select-billing-reports-date-type"
								isRequired
								label="Date Type"
								onChange={(k) => set("dateType", String(k) as DateType)}
								options={DATE_TYPES}
								value={draft.dateType}
							/>
						</FieldSpan>
					) : null}
					{hasPeriod ? (
						<>
							<FieldSpan span={2}>
								<DatePicker
									data-testid="input-billing-reports-from"
									label="From"
									onChange={(v) => {
										setFrom(v);
										setToError(undefined);
									}}
									value={from}
								/>
							</FieldSpan>
							<FieldSpan span={2}>
								<DatePicker
									data-testid="input-billing-reports-to"
									error={toError}
									label="To"
									onChange={(v) => {
										setTo(v);
										setToError(undefined);
									}}
									value={to}
								/>
							</FieldSpan>
						</>
					) : null}
					{isBalance ? (
						<>
							<FieldSpan span={3}>
								<Select
									data-testid="select-billing-reports-source-company"
									label="Source Company"
									onChange={(k) => set("sourceCompany", String(k))}
									options={[
										{ id: "all", label: "All" },
										...agentCompanies
											.filter((a) => !a.ynDeleted)
											.map((a) => ({
												id: a.id,
												label: a.ynIsActive
													? a.CompanyName
													: `${a.CompanyName} (inactive)`,
											})),
									]}
									value={draft.sourceCompany}
								/>
							</FieldSpan>
							<FieldSpan span={3}>
								<Select
									data-testid="select-billing-reports-billing-company"
									label="Billing Company"
									onChange={(k) => set("billingCompany", String(k))}
									options={[
										{ id: "all", label: "All" },
										...billingCompanies
											.filter((b) => !b.ynDeleted)
											.map((b) => ({
												id: b.id,
												label: b.ynIsActive
													? b.CompanyName
													: `${b.CompanyName} (inactive)`,
											})),
									]}
									value={draft.billingCompany}
								/>
							</FieldSpan>
						</>
					) : null}
				</FilterBar>
			</form>
			<div>
				<DataTable
					aria-label="Result"
					columns={columns}
					data-testid="tbl-billing-reports-result"
					empty={
						<EmptyState
							data-testid="billing-reports-empty"
							title="No tickets match."
						/>
					}
					getRowId={(r) => r.id}
					rowDataAttrs={(r) => ({
						"data-row": "report",
						"data-ticket-id": r.id,
					})}
					rows={rows}
				/>
				{rows.some((r) => r.hasUnavailable) ? (
					<p className="text-caption text-fg-muted mt-3">
						* Includes funds in trust that are not available yet.
					</p>
				) : null}
			</div>
		</PageBody>
	);
}
