"use client";

import { parseDate } from "@internationalized/date";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import type { Case } from "@/entities/case";
import { clientTableName } from "@/entities/client";
import { useDispositions } from "@/entities/disposition";
import { useOffenseSections } from "@/entities/offense-section";
import { type Ticket, useTickets } from "@/entities/ticket";
import {
	type CaseErrors,
	caseHref,
	NO_ERRORS,
	shiftMonths,
	useCaseLookups,
	useVisibleCases,
} from "@/features/cases-core";
import { localDate } from "@/shared/lib/format";
import { useSession } from "@/shared/lib/session";
import {
	Button,
	type Column,
	ComboBox,
	DataTable,
	DateCell,
	DateRangePicker,
	type DateValue,
	EmptyState,
	ErrorSummary,
	FilterBar,
	Link,
	Mono,
	PageBody,
	PageHeader,
	Select,
	toast,
} from "@/shared/ui";

type RangeKind = "ahead" | "back" | "none";

interface Ctx {
	today: string;
	doneDispositions: Set<string>;
	motionDispositions: Set<string>;
}

interface Def {
	id: string;
	label: string;
	dateLabel: string;
	range: RangeKind;
	adminOnly?: boolean;
	date: (t: Ticket, c: Case) => string | undefined;
	keep: (t: Ticket, c: Case, x: Ctx) => boolean;
}

const notDone = (t: Ticket, _c: Case, x: Ctx) =>
	!(t.Disposition && x.doneDispositions.has(t.Disposition));

const REPORTS: Def[] = [
	{
		id: "court-calendar",
		label: "Court Calendar",
		dateLabel: "1st Appearance Date",
		range: "ahead",
		date: (_t, c) => c["1stApp"],
		keep: notDone,
	},
	{
		id: "upcoming-cases",
		label: "Upcoming Cases",
		dateLabel: "1st Appearance Date",
		range: "ahead",
		date: (_t, c) => c["1stApp"],
		keep: notDone,
	},
	{
		id: "active-cases",
		label: "Active Cases",
		dateLabel: "Date Opened",
		range: "none",
		date: (_t, c) => c.DateOpened,
		keep: (_t, c) => c.Status === "Open",
	},
	{
		id: "closed-cases",
		label: "Closed Cases",
		dateLabel: "Date Closed",
		range: "back",
		date: (_t, c) => c.DateClosed,
		keep: (_t, c) => c.Status === "Closed",
	},
	{
		id: "case-list",
		label: "Case List With Filters",
		dateLabel: "Intake Date",
		range: "back",
		date: (t) => t.Intake,
		keep: () => true,
	},
	{
		id: "no-court",
		label: "No Court",
		dateLabel: "Intake Date",
		range: "back",
		date: (t) => t.Intake,
		keep: (_t, c) => !c["1stApp"],
	},
	{
		id: "no-disposition",
		label: "Cases with NO DISPOSITION",
		dateLabel: "Intake Date",
		range: "back",
		date: (t) => t.Intake,
		keep: (t) => !t.Disposition,
	},
	{
		id: "pro-bono",
		label: "Pro Bono Cases",
		dateLabel: "Intake Date",
		range: "back",
		date: (t) => t.Intake,
		keep: (_t, c) => Boolean(c.ynProBono),
	},
	{
		id: "appeals",
		label: "Appeals",
		dateLabel: "Intake Date",
		range: "back",
		date: (t) => t.Intake,
		keep: (t) => t.TicketPart === "appeal",
	},
	{
		id: "potential-11b",
		label: "Potential 11B",
		dateLabel: "1st Appearance Date",
		range: "none",
		date: (_t, c) => c["1stApp"],
		keep: (t, c, x) =>
			Boolean(c["1stApp"]) &&
			(c["1stApp"] ?? "") > x.today &&
			!c["11BDate"] &&
			!t.Disposition &&
			t.TicketPart !== "appeal",
	},
	{
		id: "closed-files",
		label: "Closed Files",
		dateLabel: "Date Closed",
		range: "back",
		date: (_t, c) => c.DateClosed,
		keep: (_t, c) => c.FileNumberClosed !== undefined,
	},
	{
		id: "no-info-after-motion",
		label: "No Info After Motion",
		dateLabel: "Intake Date",
		range: "back",
		date: (t) => t.Intake,
		keep: (t, _c, x) =>
			Boolean(t.Disposition && x.motionDispositions.has(t.Disposition)),
	},
	{
		id: "fines-to-pay",
		label: "Fines to Pay",
		dateLabel: "Intake Date",
		range: "back",
		date: (t) => t.Intake,
		keep: (t) => (t.HePays ?? 0) > 0 && !t.DateFinePaid,
	},
	{
		id: "fines-paid",
		label: "Fines Paid",
		dateLabel: "Date Fine Paid",
		range: "back",
		date: (t) => t.DateFinePaid,
		keep: (t) => Boolean(t.DateFinePaid),
	},
	{
		id: "offence-stats",
		label: "All Offence Stats",
		dateLabel: "",
		range: "back",
		adminOnly: true,
		date: (t) => t.Intake,
		keep: () => true,
	},
];

interface Range {
	start: DateValue;
	end: DateValue;
}

const defaultRange = (kind: RangeKind): Range | null => {
	const today = localDate();
	if (kind === "none") return null;
	return kind === "ahead"
		? { start: parseDate(today), end: parseDate(shiftMonths(today, 1)) }
		: { start: parseDate(shiftMonths(today, -1)), end: parseDate(today) };
};

interface Applied {
	report: string;
	range: Range | null;
	office: string;
	court: string | null;
	client: string | null;
}

interface WatchRow {
	id: string;
	ticket: Ticket;
	kase: Case;
	date?: string;
}

interface StatRow {
	id: string;
	section: string;
	count: number;
}

/** `/cases/watch-list` (SCR-CASE-10): watch-list and court-calendar reports, one ticket per line. */
export default function CasesWatchListPage() {
	const router = useRouter();
	const role = useSession()?.role;
	const lookups = useCaseLookups();
	const cases = useVisibleCases();
	const tickets = useTickets();
	const dispositions = useDispositions();
	const sections = useOffenseSections();

	const available = REPORTS.filter(
		(r) => !r.adminOnly || role === "ROLE-ADMIN",
	);
	const [report, setReport] = useState<string>("upcoming-cases");
	const [range, setRange] = useState<Range | null>(defaultRange("ahead"));
	const [office, setOffice] = useState("all");
	const [court, setCourt] = useState<string | null>(null);
	const [client, setClient] = useState<string | null>(null);
	const [applied, setApplied] = useState<Applied | null>({
		report: "upcoming-cases",
		range: defaultRange("ahead"),
		office: "all",
		court: null,
		client: null,
	});
	const [errors, setErrors] = useState<CaseErrors>(NO_ERRORS);

	const def = REPORTS.find((r) => r.id === report);

	const result = useMemo(() => {
		if (!applied) return null;
		const d = REPORTS.find((r) => r.id === applied.report);
		if (!d) return null;
		const ctx: Ctx = {
			today: localDate(),
			doneDispositions: new Set(
				dispositions
					.filter(
						(x) =>
							x.SystemCode &&
							["not-retained", "no-go", "cnf"].includes(x.SystemCode),
					)
					.map((x) => x.id),
			),
			motionDispositions: new Set(
				dispositions.filter((x) => x.SystemCode === "motion").map((x) => x.id),
			),
		};
		const byCase = new Map(cases.map((c) => [c.id, c]));
		const rows: WatchRow[] = [];
		for (const t of tickets) {
			if (t.ynDeleted) continue;
			const c = byCase.get(t.fkTicketFileNumberID);
			if (!c) continue;
			if (applied.office !== "all" && t.fkOfficeLocationID !== applied.office)
				continue;
			if (applied.court && c.fkCourtID !== applied.court) continue;
			if (applied.client && c.fkClientID !== applied.client) continue;
			if (!d.keep(t, c, ctx)) continue;
			const date = d.date(t, c);
			if (d.range !== "none" && applied.range) {
				const from = applied.range.start.toString();
				const to = applied.range.end.toString();
				const day = date?.slice(0, 10);
				if (!day || day < from || day > to) continue;
			}
			rows.push({ id: t.id, ticket: t, kase: c, date });
		}
		if (d.id === "offence-stats") {
			const counts = new Map<string, number>();
			for (const r of rows) {
				const key = r.ticket.fkOffenseSectionID ?? "";
				counts.set(key, (counts.get(key) ?? 0) + 1);
			}
			const stats: StatRow[] = [...counts.entries()].map(([sid, count]) => {
				const s = sections.find((x) => x.id === sid);
				return {
					id: sid || "none",
					section: s
						? [s.SectionNumber, s.ShortForm].filter(Boolean).join(" ")
						: "No offence section",
					count,
				};
			});
			return { def: d, stats, rows: [] as WatchRow[] };
		}
		rows.sort((a, b) => (a.date ?? "").localeCompare(b.date ?? ""));
		return { def: d, stats: null, rows };
	}, [applied, cases, tickets, dispositions, sections]);

	const changeReport = (id: string) => {
		setReport(id);
		const kind = REPORTS.find((r) => r.id === id)?.range ?? "none";
		setRange(defaultRange(kind));
		setApplied(null);
		setErrors(NO_ERRORS);
	};

	const preview = () => {
		const missing = [];
		if (!report)
			missing.push({ field: "select-watch-list-report", label: "Report" });
		if (def && def.range !== "none" && !range)
			missing.push({
				field: "input-watch-list-range",
				label: "Between 2 Specified Dates",
			});
		setErrors({ missing, invalid: {} });
		if (missing.length > 0) return;
		setApplied({
			report,
			range: def?.range === "none" ? null : range,
			office,
			court,
			client,
		});
	};

	const columns: Column<WatchRow>[] = [
		{
			id: "pot",
			name: "POT #",
			width: 136,
			isRowHeader: true,
			render: (r) => <Mono>{r.ticket.POT}</Mono>,
		},
		{
			id: "file",
			name: "File #",
			width: 104,
			render: (r) => (
				<Link
					data-testid="cases-watch-list-link-file"
					href={caseHref(r.kase.id)}
				>
					<Mono>{r.kase.FileNumber}</Mono>
				</Link>
			),
		},
		{
			id: "client",
			name: "Client",
			render: (r) => (
				<Link
					className="block truncate"
					data-testid="cases-watch-list-link-client"
					href={`/clients/${r.kase.fkClientID}`}
				>
					{clientTableName(lookups.clientById(r.kase.fkClientID))}
				</Link>
			),
		},
		{
			id: "court",
			name: "Court",
			render: (r) => lookups.courtName(r.kase.fkCourtID),
		},
		{
			id: "office",
			name: "Office",
			width: 160,
			render: (r) => lookups.officeName(r.ticket.fkOfficeLocationID),
		},
		{
			id: "date",
			name: result?.def.dateLabel || "Date",
			width: 176,
			render: (r) => <DateCell value={r.date} />,
		},
		{
			id: "disposition",
			name: "Disposition",
			width: 152,
			render: (r) =>
				dispositions.find((d) => d.id === r.ticket.Disposition)?.Description ??
				"",
		},
	];
	const statColumns: Column<StatRow>[] = [
		{
			id: "offence-section",
			name: "Offence Section",
			isRowHeader: true,
			render: (r) => r.section,
		},
		{
			id: "tickets",
			name: "Tickets",
			width: 160,
			align: "right",
			render: (r) => String(r.count),
		},
	];

	const empty = (
		<EmptyState
			data-testid="cases-watch-list-empty"
			title="No records found."
		/>
	);

	return (
		<PageBody data-testid="page-cases-watch-list">
			<PageHeader
				breadcrumbs={[
					{ label: "Cases", href: "/cases" },
					{ label: "Watch List" },
				]}
				primary={
					<Button
						data-testid="cases-watch-list-btn-preview"
						onPress={preview}
						variant="primary"
					>
						Preview
					</Button>
				}
				secondary={[
					<Button
						data-testid="cases-watch-list-btn-print"
						disabledReason={applied ? undefined : "Preview the report first."}
						isDisabled={!applied}
						key="print"
						onPress={() => toast.success("PDF ready")}
						variant="secondary"
					>
						Print
					</Button>,
				]}
				title="Watch List"
			/>
			{errors.missing.length ? (
				<div className="mb-4">
					<ErrorSummary errors={errors.missing} scope="cases-watch-list" />
				</div>
			) : null}
			<FilterBar data-testid="pnl-cases-watch-list-filters">
				<Select
					data-testid="select-watch-list-report"
					isRequired
					label="Report"
					onChange={(k) => k !== null && changeReport(String(k))}
					options={available.map((r) => ({ id: r.id, label: r.label }))}
					value={report}
				/>
				<DateRangePicker
					data-testid="input-watch-list-range"
					description={
						def?.range === "none" ? "Not used by this report" : undefined
					}
					isDisabled={def?.range === "none"}
					isRequired
					label="Between 2 Specified Dates"
					onChange={(v) => setRange(v as Range | null)}
					value={range}
				/>
				<Select
					data-testid="select-watch-list-office"
					label="Office Options"
					onChange={(k) => setOffice(k === null ? "all" : String(k))}
					options={[
						{ id: "all", label: "All offices" },
						...lookups.officeOptions,
					]}
					value={office}
				/>
				<ComboBox
					data-testid="input-watch-list-court"
					label="Court"
					onSelectionChange={(k) => setCourt(k === null ? null : String(k))}
					options={lookups.courtOptions}
					placeholder="All courts"
					selectedKey={court}
				/>
				<ComboBox
					data-testid="input-watch-list-client"
					label="Client"
					onSelectionChange={(k) => setClient(k === null ? null : String(k))}
					options={lookups.clientOptions}
					placeholder="All clients"
					selectedKey={client}
				/>
			</FilterBar>
			{result?.stats ? (
				<DataTable
					aria-label="Watch list results"
					columns={statColumns}
					data-testid="tbl-cases-watch-list"
					empty={empty}
					getRowId={(r) => r.id}
					rowDataAttrs={(r) => ({
						"data-row": "offence-stat",
						"data-section": r.id,
					})}
					rows={result.stats}
				/>
			) : result ? (
				<DataTable
					aria-label="Watch list results"
					columns={columns}
					data-testid="tbl-cases-watch-list"
					dependencies={[result.def.dateLabel]}
					empty={empty}
					getRowId={(r) => r.id}
					onRowAction={(r) => router.push(caseHref(r.kase.id))}
					rowDataAttrs={(r) => ({
						"data-row": "watch-ticket",
						"data-pot": r.ticket.POT,
					})}
					rows={result.rows}
				/>
			) : (
				<EmptyState
					data-testid="cases-watch-list-prompt"
					description="Choose a report and select Preview."
					title="No report yet."
				/>
			)}
		</PageBody>
	);
}
