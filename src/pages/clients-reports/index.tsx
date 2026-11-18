"use client";

import { parseDate } from "@internationalized/date";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useCases } from "@/entities/case";
import { type Client, useClients } from "@/entities/client";
import { useCourts } from "@/entities/court";
import { useSources } from "@/entities/source";
import { type Ticket, useTickets } from "@/entities/ticket";
import { clientHref } from "@/features/clients-core";
import { localDate } from "@/shared/lib/format";
import { msg } from "@/shared/lib/messages";
import { useSession } from "@/shared/lib/session";
import {
	Button,
	type Column,
	DataTable,
	DateCell,
	DatePicker,
	EmptyState,
	ErrorSummary,
	type FieldErrorRef,
	FieldSpan,
	Mono,
	PageBody,
	PageHeader,
	Select,
	toast,
} from "@/shared/ui";

type ReportId = "monthly" | "email" | "duplicates";

interface MonthlyLine {
	key: string;
	client: Client;
	ticket?: Ticket;
	fileNumber?: number;
	court?: string;
}
interface EmailLine {
	key: string;
	email: string;
}
interface DuplicateLine {
	key: string;
	group: string;
	client: Client;
}

type Result =
	| { report: "monthly"; rows: MonthlyLine[] }
	| { report: "email"; rows: EmailLine[] }
	| { report: "duplicates"; rows: DuplicateLine[] };

const monthBounds = () => {
	const now = new Date();
	const y = now.getFullYear();
	const m = now.getMonth();
	return {
		from: localDate(new Date(y, m, 1)),
		to: localDate(new Date(y, m + 1, 0)),
	};
};

const norm = (v: string | undefined) => (v ?? "").trim().toLowerCase();
const byName = (a: Client, b: Client) =>
	a.Lastname.localeCompare(b.Lastname) ||
	(a.FirstName ?? "").localeCompare(b.FirstName ?? "");

const ANY_YES_NO = (yes: string, no: string, anyLabel = "Any") => [
	{ id: "any", label: anyLabel },
	{ id: "with", label: yes },
	{ id: "without", label: no },
];

/** SCR-CLI-05: Monthly Source Report, Email List and Duplicate Clients. */
export default function ClientsReports() {
	const router = useRouter();
	const session = useSession();
	const isAdmin = session?.role === "ROLE-ADMIN";
	const clients = useClients();
	const tickets = useTickets();
	const cases = useCases();
	const courts = useCourts();
	const sources = useSources();

	const [report, setReport] = useState<ReportId>("monthly");
	const [from, setFrom] = useState(() => monthBounds().from);
	const [to, setTo] = useState(() => monthBounds().to);
	const [clientKind, setClientKind] = useState("all");
	const [disposition, setDisposition] = useState("any");
	const [courtDate, setCourtDate] = useState("any");
	const [courtFrom, setCourtFrom] = useState("");
	const [courtTo, setCourtTo] = useState("");
	const [result, setResult] = useState<Result | null>(null);
	const [errors, setErrors] = useState<
		(FieldErrorRef & { message?: string })[]
	>([]);

	const messageOf = (testId: string) =>
		errors.find((e) => e.field === testId)?.message;
	const invalid = (testId: string) => errors.some((e) => e.field === testId);

	const changeReport = (id: ReportId) => {
		setReport(id);
		setResult(null);
		setErrors([]);
	};

	const active = clients.filter((c) => !c.ynDeleted);
	const sourceName = (id: string | undefined) =>
		sources.find((s) => s.id === id)?.Source ?? "";

	const view = () => {
		const out: (FieldErrorRef & { message?: string })[] = [];
		const badFormat = (field: string, label: string) =>
			out.push({
				field,
				label,
				message: `${label} ${msg("MSG_GLOBAL_E31")}`,
			});
		if (report === "monthly") {
			if (!from)
				out.push({ field: "input-clients-report-from", label: "From" });
			if (!to) out.push({ field: "input-clients-report-to", label: "To" });
			if (from && to && from > to) badFormat("input-clients-report-to", "To");
		}
		if (report === "email") {
			if (courtFrom && !courtTo)
				out.push({
					field: "input-clients-report-court-to",
					label: "Court Date To",
				});
			if (courtTo && !courtFrom)
				out.push({
					field: "input-clients-report-court-from",
					label: "Court Date From",
				});
			if (courtFrom && courtTo && courtFrom > courtTo)
				badFormat("input-clients-report-court-to", "Court Date To");
		}
		setErrors(out);
		if (out.length > 0) {
			setResult(null);
			return;
		}

		if (report === "monthly") {
			const lines: MonthlyLine[] = [];
			const inRange = active
				.filter((c) => c.IntakeDate >= from && c.IntakeDate <= to)
				.sort(
					(a, b) => a.IntakeDate.localeCompare(b.IntakeDate) || byName(a, b),
				);
			for (const c of inRange) {
				const mine = tickets.filter(
					(t) => t.fkClientID === c.id && !t.ynDeleted,
				);
				if (mine.length === 0) {
					lines.push({ key: c.id, client: c });
					continue;
				}
				for (const t of mine) {
					const k = cases.find((x) => x.id === t.fkTicketFileNumberID);
					lines.push({
						key: `${c.id}:${t.id}`,
						client: c,
						ticket: t,
						fileNumber: k?.FileNumber,
						court: courts.find((x) => x.id === k?.fkCourtID)?.CourtName,
					});
				}
			}
			setResult({ report: "monthly", rows: lines });
		} else if (report === "email") {
			const seen = new Set<string>();
			const emails: EmailLine[] = [];
			for (const c of active) {
				const email = (c.Email ?? "").trim();
				if (!email || seen.has(email.toLowerCase())) continue;
				const mine = tickets.filter(
					(t) => t.fkClientID === c.id && !t.ynDeleted,
				);
				if (mine.length === 0) continue;
				// "Active": at least one live ticket still without a disposition (REQ-CLI-13, D-CLI-33)
				const hasOpen = mine.some((t) => !t.Disposition);
				if (clientKind === "active" && !hasOpen) continue;
				if (clientKind === "inactive" && hasOpen) continue;
				const ok = mine.some((t) => {
					const k = cases.find((x) => x.id === t.fkTicketFileNumberID);
					const app = k?.["1stApp"];
					if (disposition === "with" && !t.Disposition) return false;
					if (disposition === "without" && t.Disposition) return false;
					if (courtDate === "with" && !app) return false;
					if (courtDate === "without" && app) return false;
					if (
						courtFrom &&
						courtTo &&
						!(app && app >= courtFrom && app <= courtTo)
					)
						return false;
					return true;
				});
				if (!ok) continue;
				seen.add(email.toLowerCase());
				emails.push({ key: email.toLowerCase(), email });
			}
			emails.sort((a, b) => a.email.localeCompare(b.email));
			setResult({ report: "email", rows: emails });
		} else {
			const groups = new Map<string, Client[]>();
			for (const c of active) {
				const key = [c.FirstName, c.Lastname, c.Address].map(norm).join("|");
				groups.set(key, [...(groups.get(key) ?? []), c]);
			}
			const rows: DuplicateLine[] = [];
			let n = 0;
			for (const list of groups.values()) {
				if (list.length < 2) continue;
				n += 1;
				for (const c of list.sort(byName))
					rows.push({ key: c.id, group: `Group ${n}`, client: c });
			}
			setResult({ report: "duplicates", rows });
		}
	};

	const emailRows = result?.report === "email" ? result.rows : [];

	const copyList = () => {
		void navigator.clipboard?.writeText(
			emailRows.map((r) => r.email).join("\n"),
		);
		toast.success("List copied");
	};
	const downloadCsv = () => {
		const blob = new Blob([emailRows.map((r) => r.email).join("\n")], {
			type: "text/csv",
		});
		const url = URL.createObjectURL(blob);
		const a = document.createElement("a");
		a.href = url;
		a.download = "emails.csv";
		a.click();
		URL.revokeObjectURL(url);
	};

	const monthlyColumns: Column<MonthlyLine>[] = [
		{
			id: "intake-date",
			name: "Intake Date",
			width: 96,
			render: (r) => <DateCell value={r.client.IntakeDate} />,
		},
		{
			id: "last-name",
			name: "Last Name",
			isRowHeader: true,
			wrap: true,
			render: (r) => r.client.Lastname,
		},
		{
			id: "city",
			name: "City",
			wrap: true,
			render: (r) => r.client.City ?? "",
		},
		{
			id: "client-source",
			name: "Client Source",
			wrap: true,
			render: (r) => sourceName(r.client.fkSourceID),
		},
		{
			id: "file",
			name: "File #",
			width: 64,
			render: (r) => <Mono>{r.fileNumber ?? ""}</Mono>,
		},
		{
			id: "ticket-intake",
			name: "Ticket Intake",
			width: 96,
			render: (r) => <DateCell value={r.ticket?.Intake} />,
		},
		{
			id: "court",
			name: "Court",
			wrap: true,
			render: (r) => r.court ?? "",
		},
		{
			id: "ticket-source",
			name: "Ticket Source",
			wrap: true,
			render: (r) => sourceName(r.ticket?.fkSourceID),
		},
		{
			id: "home-phone",
			name: "Home Phone",
			width: 120,
			render: (r) => r.client.homephone ?? "",
		},
		{
			id: "business-phone",
			name: "Business Phone",
			width: 120,
			render: (r) => r.client.businessphone ?? "",
		},
		{
			id: "cell",
			name: "Cell",
			width: 120,
			render: (r) => r.client.Cell ?? "",
		},
	];

	const duplicateColumns: Column<DuplicateLine>[] = [
		{ id: "group", name: "Group", width: 140, render: (r) => r.group },
		{
			id: "last-name",
			name: "Last Name",
			isRowHeader: true,
			render: (r) => r.client.Lastname,
		},
		{
			id: "first-name",
			name: "First Name",
			render: (r) => r.client.FirstName ?? "",
		},
		{ id: "address", name: "Address", render: (r) => r.client.Address ?? "" },
		{
			id: "intake-date",
			name: "Intake Date",
			width: 140,
			render: (r) => <DateCell value={r.client.IntakeDate} />,
		},
	];

	const emailColumns: Column<EmailLine>[] = [
		{ id: "email", name: "Email", isRowHeader: true, render: (r) => r.email },
	];

	const reportOptions = [
		{ id: "monthly", label: "Monthly Source Report" },
		{ id: "email", label: "Email List" },
		...(isAdmin ? [{ id: "duplicates", label: "Duplicate Clients" }] : []),
	];

	const noRecords = <EmptyState title={msg("MSG_CLI_I02")} />;

	const secondary =
		result?.report === "monthly"
			? [
					<Button
						data-testid="clients-reports-btn-pdf"
						key="pdf"
						onPress={() => toast.success("PDF ready")}
						variant="secondary"
					>
						PDF
					</Button>,
				]
			: result?.report === "email"
				? [
						<Button
							data-testid="clients-reports-btn-copy"
							key="copy"
							onPress={copyList}
							variant="secondary"
						>
							Copy list
						</Button>,
						<Button
							data-testid="clients-reports-btn-csv"
							key="csv"
							onPress={downloadCsv}
							variant="secondary"
						>
							Download CSV
						</Button>,
					]
				: undefined;

	return (
		<PageBody data-testid="page-clients-reports">
			<PageHeader
				breadcrumbs={[
					{ label: "Clients", href: "/clients" },
					{ label: "Reports" },
				]}
				primary={
					<Button
						data-testid="clients-reports-btn-view"
						onPress={view}
						variant="primary"
					>
						View
					</Button>
				}
				secondary={secondary}
				title="Client Reports"
			/>

			{errors.length > 0 ? (
				<div className="mb-6 max-w-5xl">
					<ErrorSummary
						errors={errors.map(({ field, label }) => ({ field, label }))}
						scope="clients-reports"
					/>
				</div>
			) : null}

			<div className="grid max-w-5xl grid-cols-6 gap-x-5 gap-y-4">
				<FieldSpan span={2}>
					<Select
						data-testid="select-clients-report"
						isRequired
						label="Report"
						onSelectionChange={(k) => changeReport(String(k) as ReportId)}
						options={reportOptions}
						selectedKey={report}
					/>
				</FieldSpan>
				{report === "monthly" ? (
					<>
						<FieldSpan span={2}>
							<DatePicker
								data-testid="input-clients-report-from"
								isInvalid={invalid("input-clients-report-from")}
								isRequired
								label="From"
								onChange={(d) => setFrom(d ? d.toString() : "")}
								value={from ? parseDate(from) : null}
							/>
						</FieldSpan>
						<FieldSpan span={2}>
							<DatePicker
								data-testid="input-clients-report-to"
								error={messageOf("input-clients-report-to")}
								isInvalid={invalid("input-clients-report-to")}
								isRequired
								label="To"
								onChange={(d) => setTo(d ? d.toString() : "")}
								value={to ? parseDate(to) : null}
							/>
						</FieldSpan>
					</>
				) : null}
				{report === "email" ? (
					<>
						<FieldSpan span={2}>
							<Select
								data-testid="select-clients-report-clients"
								label="Clients"
								onSelectionChange={(k) => setClientKind(String(k))}
								options={[
									{ id: "all", label: "All" },
									{ id: "active", label: "Active" },
									{ id: "inactive", label: "Not active" },
								]}
								selectedKey={clientKind}
							/>
						</FieldSpan>
						<FieldSpan span={2}>
							<Select
								data-testid="select-clients-report-disposition"
								label="Disposition"
								onSelectionChange={(k) => setDisposition(String(k))}
								options={ANY_YES_NO("With disposition", "Without disposition")}
								selectedKey={disposition}
							/>
						</FieldSpan>
						<FieldSpan span={2}>
							<Select
								data-testid="select-clients-report-court-date"
								label="Court Date"
								onSelectionChange={(k) => setCourtDate(String(k))}
								options={ANY_YES_NO("With court date", "Without court date")}
								selectedKey={courtDate}
							/>
						</FieldSpan>
						<FieldSpan span={2}>
							<DatePicker
								data-testid="input-clients-report-court-from"
								error={messageOf("input-clients-report-court-from")}
								isInvalid={invalid("input-clients-report-court-from")}
								label="Court Date From"
								onChange={(d) => setCourtFrom(d ? d.toString() : "")}
								value={courtFrom ? parseDate(courtFrom) : null}
							/>
						</FieldSpan>
						<FieldSpan span={2}>
							<DatePicker
								data-testid="input-clients-report-court-to"
								error={messageOf("input-clients-report-court-to")}
								isInvalid={invalid("input-clients-report-court-to")}
								label="Court Date To"
								onChange={(d) => setCourtTo(d ? d.toString() : "")}
								value={courtTo ? parseDate(courtTo) : null}
							/>
						</FieldSpan>
					</>
				) : null}
			</div>

			<section className="mt-8">
				{result === null ? (
					<p
						className="text-body text-fg-muted"
						data-testid="clients-reports-hint"
					>
						Choose a report and select View.
					</p>
				) : (
					<>
						<h2 className="text-heading text-fg mb-2 font-semibold">Results</h2>
						{result.report === "monthly" ? (
							<div>
								<div>
									<DataTable
										aria-label="Results"
										columns={monthlyColumns}
										data-testid="tbl-clients-report-monthly"
										empty={noRecords}
										getRowId={(r) => r.key}
										rowDataAttrs={(r) => ({
											"data-row": "report-line",
											"data-client-id": r.client.id,
											...(r.ticket ? { "data-ticket-id": r.ticket.id } : {}),
										})}
										rows={result.rows}
									/>
								</div>
							</div>
						) : null}
						{result.report === "email" ? (
							<DataTable
								aria-label="Results"
								columns={emailColumns}
								data-testid="tbl-clients-report-emails"
								empty={noRecords}
								getRowId={(r) => r.key}
								rowDataAttrs={(r) => ({
									"data-row": "report-line",
									"data-email": r.email,
								})}
								rows={result.rows}
							/>
						) : null}
						{result.report === "duplicates" ? (
							<DataTable
								aria-label="Results"
								columns={duplicateColumns}
								data-testid="tbl-clients-report-duplicates"
								empty={noRecords}
								getRowId={(r) => r.key}
								onRowAction={(r) => router.push(clientHref(r.client.id))}
								rowDataAttrs={(r) => ({
									"data-row": "report-line",
									"data-client-id": r.client.id,
								})}
								rows={result.rows}
							/>
						) : null}
					</>
				)}
			</section>
		</PageBody>
	);
}
