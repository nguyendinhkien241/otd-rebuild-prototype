"use client";

import { parseDate } from "@internationalized/date";
import { useCallback, useMemo, useState } from "react";
import { useBankAccounts } from "@/entities/bank-account";
import { useBankTypes } from "@/entities/bank-type";
import { useCases } from "@/entities/case";
import { useClients } from "@/entities/client";
import { useClientTrustTransactions } from "@/entities/client-trust-transaction";
import {
	ClientTrustTransactionStatusSystemCodeLabels,
	useClientTrustTransactionStatuses,
} from "@/entities/client-trust-transaction-status";
import { useClientTrustTransactionTickets } from "@/entities/client-trust-transaction-tickets";
import {
	DepositTrustDepositKindLabels,
	useDepositTrusts,
} from "@/entities/deposit-trust";
import { useOffices } from "@/entities/office";
import { usePaymentTypes } from "@/entities/payment-type";
import { useProgramSettings } from "@/entities/program-settings";
import { useTickets } from "@/entities/ticket";
import { formatMoney, localDate } from "@/shared/lib/format";
import { MESSAGE_PARTS, msg } from "@/shared/lib/messages";
import { useSession } from "@/shared/lib/session";
import { entryCode, trustBalances } from "@/shared/lib/trust-balance";
import {
	Button,
	type Column,
	ComboBox,
	DataTable,
	DateCell,
	DatePicker,
	EmptyState,
	FieldSpan,
	MoneyCell,
	Mono,
	NoAccess,
	NumberField,
	PageBody,
	PageHeader,
	Select,
	Tab,
	TabList,
	TabPanel,
	Tabs,
	toast,
} from "@/shared/ui";
import {
	useDisbursementRows,
	useReceiptRows,
} from "@/widgets/trust-accounting-core";

type ReportTab = "trust-books" | "year-end";
type ReportId =
	| "ledger"
	| "receipts"
	| "disbursements"
	| "balances"
	| "deposits";

const REPORTS: { id: ReportId; label: string }[] = [
	{ id: "ledger", label: "Client Trust Ledger" },
	{ id: "receipts", label: "Trust Receipts Journal" },
	{ id: "disbursements", label: "Trust Disbursements Journal" },
	{ id: "balances", label: "Client Trust Balances" },
	{ id: "deposits", label: "Deposit Listing" },
];

interface Params {
	report: ReportId;
	from: string;
	to: string;
	asAt: string;
	account: string;
	office: string;
	client: string;
	yearEndAsAt: string;
	months: number;
}

type Cell = string | number | undefined;
type Row = { id: string } & Record<string, Cell>;
type Kind = "text" | "wrap" | "mono" | "date" | "money";
interface Spec {
	id: string;
	name: string;
	kind: Kind;
	width?: number;
}

const SPECS: Record<ReportId | "year-end", Spec[]> = {
	ledger: [
		{ id: "date", name: "Date", kind: "date", width: 136 },
		{ id: "client", name: "Client", kind: "wrap" },
		{ id: "offence", name: "Offence #", kind: "mono", width: 136 },
		{ id: "description", name: "Description", kind: "wrap" },
		{ id: "debit", name: "Debit", kind: "money", width: 120 },
		{ id: "credit", name: "Credit", kind: "money", width: 120 },
		{ id: "balance", name: "Balance", kind: "money", width: 128 },
	],
	receipts: [
		{ id: "date", name: "Date", kind: "date", width: 136 },
		{ id: "receipt", name: "Receipt #", kind: "mono", width: 112 },
		{ id: "client", name: "Client", kind: "wrap" },
		{ id: "offence", name: "Offence #", kind: "mono", width: 152 },
		{ id: "type", name: "Type", kind: "text", width: 128 },
		{ id: "account", name: "Account", kind: "wrap" },
		{ id: "amount", name: "Amount", kind: "money", width: 120 },
		{ id: "status", name: "Status", kind: "text", width: 104 },
	],
	disbursements: [
		{ id: "date", name: "Date", kind: "date", width: 136 },
		{ id: "voucher", name: "Voucher #", kind: "mono", width: 112 },
		{ id: "purpose", name: "Purpose", kind: "text", width: 136 },
		{ id: "recipient", name: "Recipient", kind: "wrap" },
		{ id: "method", name: "Method", kind: "text", width: 144 },
		{ id: "account", name: "Account", kind: "wrap" },
		{ id: "amount", name: "Amount", kind: "money", width: 120 },
		{ id: "status", name: "Status", kind: "text", width: 112 },
	],
	balances: [
		{ id: "offence", name: "Offence #", kind: "mono", width: 136 },
		{ id: "client", name: "Client", kind: "wrap" },
		{ id: "case-file", name: "Case File #", kind: "mono", width: 120 },
		{ id: "book", name: "Book Balance", kind: "money", width: 144 },
		{ id: "available", name: "Available Balance", kind: "money", width: 168 },
	],
	deposits: [
		{ id: "deposit", name: "Deposit #", kind: "mono", width: 112 },
		{ id: "date", name: "Date", kind: "date", width: 136 },
		{ id: "type", name: "Type", kind: "text", width: 128 },
		{ id: "account", name: "Account", kind: "wrap" },
		{ id: "office", name: "Office", kind: "wrap" },
		{ id: "breakdown", name: "Breakdown", kind: "wrap", width: 280 },
	],
	"year-end": [
		{ id: "offence", name: "Offence #", kind: "mono", width: 136 },
		{ id: "client", name: "Client", kind: "wrap" },
		{ id: "case-file", name: "Case File #", kind: "mono", width: 120 },
		{ id: "balance", name: "Balance", kind: "money", width: 128 },
		{ id: "last", name: "Last Activity", kind: "date", width: 144 },
	],
};

function toColumns(specs: Spec[]): Column<Row>[] {
	return specs.map((s, i) => ({
		id: s.id,
		name: s.name,
		width: s.width,
		isRowHeader: i === 0,
		align: s.kind === "money" ? "right" : undefined,
		wrap: s.kind === "wrap" || undefined,
		render: (r) => {
			const v = r[s.id];
			if (s.kind === "date")
				return <DateCell value={v === undefined ? undefined : String(v)} />;
			if (s.kind === "money")
				return <MoneyCell value={typeof v === "number" ? v : undefined} />;
			if (s.kind === "mono") return v === undefined ? null : <Mono>{v}</Mono>;
			return v === undefined ? "" : String(v);
		},
	}));
}

function shiftDays(day: string, n: number): string {
	const d = new Date(`${day}T00:00:00Z`);
	d.setUTCDate(d.getUTCDate() + n);
	return d.toISOString().slice(0, 10);
}

function shiftMonths(day: string, n: number): string {
	const [y = 0, m = 1, dd = 1] = day.split("-").map(Number);
	const last = new Date(Date.UTC(y, m - 1 + n + 1, 0)).getUTCDate();
	return new Date(Date.UTC(y, m - 1 + n, Math.min(dd, last)))
		.toISOString()
		.slice(0, 10);
}

const cents = (n: number) => Math.round(n * 100) / 100;

/** Trust Reports (SCR-TRU-08, REQ-TRU-13, 14): trust books (ledger, journals, balances, deposit listing) and the
 *  Year End Unchanged Balances report; ROLE-ADMIN only. */
export default function TrustAccountingReportsPage() {
	const role = useSession()?.role;
	const entries = useClientTrustTransactions();
	const entryTickets = useClientTrustTransactionTickets();
	const statuses = useClientTrustTransactionStatuses();
	const paymentTypes = usePaymentTypes();
	const deposits = useDepositTrusts();
	const tickets = useTickets();
	const cases = useCases();
	const clients = useClients();
	const accounts = useBankAccounts();
	const bankTypes = useBankTypes();
	const offices = useOffices();
	const receiptRows = useReceiptRows();
	const disbursementRows = useDisbursementRows();
	const [pgs] = useProgramSettings();

	const today = localDate();
	const [tab, setTab] = useState<ReportTab>("trust-books");
	const [draft, setDraft] = useState<Params>({
		report: "ledger",
		from: shiftDays(today, -30),
		to: today,
		asAt: today,
		account: "all",
		office: "all",
		client: "all",
		yearEndAsAt: today,
		months: 12,
	});
	const [applied, setApplied] = useState<{ tab: ReportTab; p: Params } | null>({
		tab: "trust-books",
		p: draft,
	});
	const [errors, setErrors] = useState<Record<string, string>>({});
	const set = <K extends keyof Params>(k: K, v: Params[K]) =>
		setDraft((d) => ({ ...d, [k]: v }));

	const clientName = useCallback(
		(id: string) => {
			const c = clients.find((x) => x.id === id);
			return c
				? c.FirstName
					? `${c.Lastname}, ${c.FirstName}`
					: c.Lastname
				: "";
		},
		[clients],
	);
	const trustTypeIds = new Set(
		bankTypes.filter((b) => b.SystemCode === "trust").map((b) => b.id),
	);
	const accountOptions = [
		{ id: "all", label: "All accounts" },
		...accounts
			.filter((a) => trustTypeIds.has(a.fkBankTypeID) && !a.ynDeleted)
			.map((a) => ({ id: a.id, label: a.AccountName })),
	];
	const officeOptions = [
		{ id: "all", label: "All offices" },
		...offices
			.filter((o) => !o.ynDeleted)
			.map((o) => ({ id: o.id, label: o.OfficeName })),
	];
	const clientOptions = useMemo(
		() => [
			{ id: "all", label: "All clients" },
			...clients
				.filter((c) => !c.ynDeleted)
				.map((c) => ({ id: c.id, label: clientName(c.id) }))
				.sort((a, b) => a.label.localeCompare(b.label)),
		],
		[clients, clientName],
	);

	const validate = (): boolean => {
		const e: Record<string, string> = {};
		const p = draft;
		if (tab === "trust-books") {
			if (p.report === "balances") {
				if (!p.asAt) e.asAt = msg("MSG_GLOBAL_E13");
			} else {
				if (!p.from) e.from = msg("MSG_GLOBAL_E13");
				if (!p.to) e.to = msg("MSG_GLOBAL_E13");
				if (p.from && p.to && p.from > p.to) {
					const parts = MESSAGE_PARTS.MSG_GLOBAL_E31 ?? [];
					e.to = `To ${parts[1] ?? ""}`;
				}
			}
		} else {
			if (!p.yearEndAsAt) e.yearEndAsAt = msg("MSG_GLOBAL_E13");
			else if (p.yearEndAsAt > today) e.yearEndAsAt = msg("MSG_GLOBAL_E29");
			if (!(p.months > 0))
				e.months = `Months ${(MESSAGE_PARTS.MSG_GLOBAL_E31 ?? [])[1] ?? ""}`;
		}
		setErrors(e);
		return Object.keys(e).length === 0;
	};

	const result = useMemo<{
		id: ReportId | "year-end";
		rows: Row[];
		shortfalls?: string[];
	} | null>(() => {
		if (!applied) return null;
		const p = applied.p;
		const accountName = (id: string) =>
			accounts.find((a) => a.id === id)?.AccountName ?? "";
		const baseBalances = {
			entries,
			entryTickets,
			statuses,
			paymentTypes,
			deposits,
			daysChequeClears: pgs?.DaysChequeClears ?? 0,
			today,
		};
		const caseFile = (ticketId: string) => {
			const t = tickets.find((x) => x.id === ticketId);
			return cases.find((c) => c.id === t?.fkTicketFileNumberID)?.FileNumber;
		};
		if (applied.tab === "year-end") {
			const bal = trustBalances({ ...baseBalances, asAt: p.yearEndAsAt });
			const cutoff = shiftMonths(p.yearEndAsAt, -p.months);
			const rows: Row[] = [];
			for (const [ticketId, b] of bal) {
				if (b.book === 0) continue;
				const lastDate = entryTickets
					.filter((l) => l.fkTicketID === ticketId)
					.map(
						(l) =>
							entries.find((e) => e.id === l.fkClientTrustTransactionID)
								?.TimeStamp ?? "",
					)
					.filter((d) => d && d <= p.yearEndAsAt)
					.sort()
					.at(-1);
				if (!lastDate || lastDate >= cutoff) continue;
				const t = tickets.find((x) => x.id === ticketId);
				rows.push({
					id: ticketId,
					offence: t?.POT,
					client: clientName(t?.fkClientID ?? ""),
					"case-file": caseFile(ticketId),
					balance: b.book,
					last: lastDate,
				});
			}
			return {
				id: "year-end",
				rows: rows.sort((a, b) => String(a.last).localeCompare(String(b.last))),
			};
		}
		const inPeriod = (d: string) =>
			d.slice(0, 10) >= p.from && d.slice(0, 10) <= p.to;
		const acct = (id: string) => p.account === "all" || p.account === id;
		const off = (id: string) => p.office === "all" || p.office === id;
		const cli = (id: string) => p.client === "all" || p.client === id;
		if (p.report === "ledger") {
			const running = new Map<string, number>();
			const rows: Row[] = [];
			const sorted = [...entries].sort(
				(a, b) =>
					a.TimeStamp.localeCompare(b.TimeStamp) ||
					a.DateTimeStamp.localeCompare(b.DateTimeStamp),
			);
			for (const e of sorted) {
				for (const l of entryTickets.filter(
					(x) => x.fkClientTrustTransactionID === e.id,
				)) {
					const next = cents(
						(running.get(l.fkTicketID) ?? 0) +
							(e.Credit > 0 ? l.Amount : -l.Amount),
					);
					running.set(l.fkTicketID, next);
					if (
						!inPeriod(e.TimeStamp) ||
						!acct(e.fkBankAccountID) ||
						!off(e.fkOfficeReceivingPaymentID) ||
						!cli(e.fkClientID)
					)
						continue;
					const code = entryCode(e, statuses);
					rows.push({
						id: `${e.id}-${l.id}`,
						date: e.TimeStamp,
						client: clientName(e.fkClientID),
						offence: tickets.find((t) => t.id === l.fkTicketID)?.POT,
						description: code
							? ClientTrustTransactionStatusSystemCodeLabels[code]
							: "",
						debit: e.Debit > 0 ? l.Amount : undefined,
						credit: e.Credit > 0 ? l.Amount : undefined,
						balance: next,
					});
				}
			}
			const shortfalls = [...trustBalances({ ...baseBalances, asAt: p.to })]
				.filter(([, b]) => b.book < 0)
				.map(
					([id, b]) =>
						`${tickets.find((t) => t.id === id)?.POT ?? id} ${formatMoney(b.book)}`,
				);
			rows.sort(
				(a, b) =>
					String(a.offence).localeCompare(String(b.offence)) ||
					String(a.date).localeCompare(String(b.date)),
			);
			return { id: "ledger", rows, shortfalls };
		}
		if (p.report === "receipts")
			return {
				id: "receipts",
				rows: receiptRows
					.filter(
						(r) =>
							!r.isOpening &&
							inPeriod(r.date) &&
							acct(r.entry.fkBankAccountID) &&
							off(r.entry.fkOfficeReceivingPaymentID) &&
							cli(r.clientId),
					)
					.map((r) => ({
						id: r.id,
						date: r.date,
						receipt: r.receiptNumber,
						client: r.client,
						offence: r.tickets,
						type: r.type,
						account: accountName(r.entry.fkBankAccountID),
						amount: r.amount,
						status: r.state,
					})),
			};
		if (p.report === "disbursements")
			return {
				id: "disbursements",
				rows: disbursementRows
					.filter((r) => {
						const t = r.transfer;
						const payoutClients = entries
							.filter((e) => e.fkClientTrustTransferID === t.id)
							.map((e) => e.fkClientID);
						return (
							inPeriod(r.date) &&
							acct(t.fkTrustBankAccountID) &&
							off(t.fkOfficeID) &&
							(p.client === "all" || payoutClients.includes(p.client))
						);
					})
					.map((r) => ({
						id: r.id,
						date: r.date,
						voucher: r.voucherNumber,
						purpose: r.purpose,
						recipient: r.recipient,
						method: r.method,
						account: r.account,
						amount: r.amount,
						status: r.state,
					})),
			};
		if (p.report === "balances") {
			const bal = trustBalances({ ...baseBalances, asAt: p.asAt });
			return {
				id: "balances",
				rows: [...bal]
					.map(([ticketId, b]) => {
						const t = tickets.find((x) => x.id === ticketId);
						return {
							id: ticketId,
							offence: t?.POT,
							client: clientName(t?.fkClientID ?? ""),
							"case-file": caseFile(ticketId),
							book: b.book,
							available: b.available,
						} as Row;
					})
					.sort((a, b) => Number(a.book) - Number(b.book)),
			};
		}
		return {
			id: "deposits",
			rows: deposits
				.filter(
					(d) =>
						inPeriod(d.Date) && acct(d.fkBankAccountID) && off(d.fkOfficeID),
				)
				.sort((a, b) => b.Date.localeCompare(a.Date))
				.map((d) => ({
					id: d.id,
					deposit: d.DepositNumber,
					date: d.Date,
					type: DepositTrustDepositKindLabels[d.DepositKind],
					account: accountName(d.fkBankAccountID),
					office: offices.find((o) => o.id === d.fkOfficeID)?.OfficeName,
					breakdown: [
						["Cash", d.CashAmount],
						["Cheque", d.ChequeAmount],
						["Visa", d.VisaAmount],
						["M/C", d.McAmount],
						["Amex", d.AmexAmount],
						["Debit", d.DebitAmount],
						["E-transfer", d.OtherAmount],
					]
						.filter(([, v]) => Number(v) > 0)
						.map(([l, v]) => `${l} ${formatMoney(Number(v))}`)
						.join(" · "),
				})),
		};
	}, [
		clientName,
		applied,
		entries,
		entryTickets,
		statuses,
		paymentTypes,
		deposits,
		tickets,
		cases,
		accounts,
		offices,
		receiptRows,
		disbursementRows,
		pgs,
		today,
	]);

	if (role !== "ROLE-ADMIN")
		return (
			<PageBody data-testid="page-trust-accounting-reports">
				<PageHeader className="pt-0" title="Trust Reports" />
				<NoAccess backHref="/" backLabel="Back to Today" />
			</PageBody>
		);

	const reportLabel =
		tab === "year-end"
			? "Year End Unchanged Balances"
			: (REPORTS.find((r) => r.id === draft.report)?.label ?? "");
	const columns = result ? toColumns(SPECS[result.id]) : [];
	const dateValue = (s: string) => (s ? parseDate(s) : null);

	return (
		<PageBody data-testid="page-trust-accounting-reports">
			<PageHeader
				breadcrumbs={[
					{ label: "Trust Accounting", href: "/trust-accounting" },
					{ label: "Trust Reports" },
				]}
				className="pt-0"
				primary={
					<Button
						data-testid="trust-accounting-reports-btn-view"
						onPress={() => {
							if (validate()) setApplied({ tab, p: draft });
						}}
						variant="primary"
					>
						View
					</Button>
				}
				secondary={[
					<Button
						data-testid="trust-accounting-reports-btn-pdf"
						key="pdf"
						onPress={() => {
							if (validate()) toast.info(`${reportLabel} PDF opened`);
						}}
						variant="secondary"
					>
						PDF
					</Button>,
				]}
				title="Trust Reports"
			/>
			<Tabs
				data-testid="trust-accounting-reports-tabs"
				onSelectionChange={(k) => {
					setTab(String(k) as ReportTab);
					setErrors({});
				}}
				selectedKey={tab}
			>
				<TabList aria-label="Report type">
					<Tab
						data-testid="trust-accounting-reports-tab-trust-books"
						id="trust-books"
					>
						Trust Books
					</Tab>
					<Tab
						data-testid="trust-accounting-reports-tab-year-end"
						id="year-end"
					>
						Year End
					</Tab>
				</TabList>
				<TabPanel id="trust-books">
					<form
						className="grid grid-cols-6 gap-x-5 gap-y-4 py-6"
						noValidate
						onSubmit={(e) => e.preventDefault()}
					>
						<FieldSpan span={draft.report === "balances" ? 3 : 6}>
							<Select
								data-testid="select-trust-accounting-reports-report"
								isRequired
								label="Report"
								onChange={(k) => set("report", String(k) as ReportId)}
								options={REPORTS}
								value={draft.report}
							/>
						</FieldSpan>
						{draft.report !== "balances" ? (
							<>
								<FieldSpan span={3}>
									<DatePicker
										data-testid="input-trust-accounting-reports-from"
										error={errors.from}
										isRequired
										label="From"
										onChange={(v) => set("from", v?.toString() ?? "")}
										value={dateValue(draft.from)}
									/>
								</FieldSpan>
								<FieldSpan span={3}>
									<DatePicker
										data-testid="input-trust-accounting-reports-to"
										error={errors.to}
										isRequired
										label="To"
										onChange={(v) => set("to", v?.toString() ?? "")}
										value={dateValue(draft.to)}
									/>
								</FieldSpan>
							</>
						) : (
							<FieldSpan span={3}>
								<DatePicker
									data-testid="input-trust-accounting-reports-as-at"
									error={errors.asAt}
									isRequired
									label="As-at Date"
									onChange={(v) => set("asAt", v?.toString() ?? "")}
									value={dateValue(draft.asAt)}
								/>
							</FieldSpan>
						)}
						{draft.report !== "balances" ? (
							<>
								<FieldSpan span={3}>
									<Select
										data-testid="select-trust-accounting-reports-account"
										label="Trust Account"
										onChange={(k) => set("account", String(k))}
										options={accountOptions}
										value={draft.account}
									/>
								</FieldSpan>
								<FieldSpan span={3}>
									<Select
										data-testid="select-trust-accounting-reports-office"
										label="Office"
										onChange={(k) => set("office", String(k))}
										options={officeOptions}
										value={draft.office}
									/>
								</FieldSpan>
							</>
						) : null}
						{["ledger", "receipts", "disbursements"].includes(draft.report) ? (
							<FieldSpan span={3}>
								<ComboBox
									data-testid="input-trust-accounting-reports-client"
									label="Client"
									onSelectionChange={(k) => set("client", String(k ?? "all"))}
									options={clientOptions}
									selectedKey={draft.client}
								/>
							</FieldSpan>
						) : null}
					</form>
				</TabPanel>
				<TabPanel id="year-end">
					<form
						className="grid grid-cols-6 gap-x-5 gap-y-4 py-6"
						noValidate
						onSubmit={(e) => e.preventDefault()}
					>
						<FieldSpan span={3}>
							<DatePicker
								data-testid="input-trust-accounting-reports-year-end-as-at"
								error={errors.yearEndAsAt}
								isRequired
								label="As-at Date"
								onChange={(v) => set("yearEndAsAt", v?.toString() ?? "")}
								value={dateValue(draft.yearEndAsAt)}
							/>
						</FieldSpan>
						<FieldSpan span={3}>
							<NumberField
								data-testid="input-trust-accounting-reports-months"
								error={errors.months}
								isRequired
								label="Months"
								minValue={0}
								onChange={(v) => set("months", Number.isNaN(v) ? 0 : v)}
								value={draft.months}
							/>
						</FieldSpan>
					</form>
				</TabPanel>
			</Tabs>
			<section aria-label="Result">
				<h2 className="text-heading text-fg mb-3 font-semibold">Result</h2>
				<DataTable
					aria-label="Result"
					columns={columns}
					data-testid="tbl-trust-accounting-reports-result"
					empty={
						<EmptyState
							data-testid="trust-accounting-reports-empty"
							title="No records match."
						/>
					}
					getRowId={(r) => r.id}
					rowDataAttrs={(r) => ({
						"data-row": "trust-report",
						"data-key": r.id,
					})}
					rows={result?.rows ?? []}
				/>
				{result?.id === "ledger" ? (
					<p
						className="text-body text-fg-2 mt-4"
						data-testid="pnl-trust-accounting-reports-shortfalls"
					>
						<span className="text-fg font-semibold">Shortfalls: </span>
						{result.shortfalls?.length ? result.shortfalls.join(", ") : "None"}
					</p>
				) : null}
			</section>
		</PageBody>
	);
}
