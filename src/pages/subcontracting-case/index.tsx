"use client";

import { useParams } from "next/navigation";
import { useState } from "react";
import { useAgents } from "@/entities/agent";
import { useAgentCompanies } from "@/entities/agent-company";
import { useCases } from "@/entities/case";
import { useClients } from "@/entities/client";
import { useCourts } from "@/entities/court";
import { useIcons } from "@/entities/icon";
import { useProgramSettings } from "@/entities/program-settings";
import { openSnapshot, useSnapShots } from "@/entities/snap-shot";
import { useSubPayments } from "@/entities/sub-payment";
import { type Ticket, useTickets } from "@/entities/ticket";
import {
	isValidFee,
	missingForWorksheet,
	type PayLine,
	paidTo,
	paymentStatus,
	reissueWorksheet,
	transferTickets,
	useWarningQueue,
	W03Message,
	type Warning,
} from "@/features/subcontracting-flow";
import { formatMoney } from "@/shared/lib/format";
import { msg } from "@/shared/lib/messages";
import { useSession } from "@/shared/lib/session";
import {
	Button,
	CAD,
	type Column,
	DataTable,
	DateCell,
	EmptyState,
	ErrorSummary,
	type FieldErrorRef,
	FieldSpan,
	FormSection,
	type Key,
	Link,
	MoneyCell,
	Mono,
	NumberField,
	PageBody,
	PageHeader,
	Select,
	type Selection,
	TextField,
	toast,
} from "@/shared/ui";

const F = {
	transferTo: "select-subcontracting-case-transfer-to",
	instructions: "input-subcontracting-case-instructions",
};
const amountField = (ticketId: string) =>
	`input-subcontracting-case-amount-${ticketId}`;

interface WorksheetRow {
	id: string;
	pot: string;
	date: string;
	file: string;
}

/** Sub Contracting of one Case: pick tickets, give them to an agent company with a sub fee, issue the worksheet
 *  (SCR-SUB-01). The route id is the Case. */
export default function SubcontractingCasePage() {
	const params = useParams<{ id: string }>();
	const caseId = params?.id ?? "";
	const session = useSession();
	const kase = useCases().find((c) => c.id === caseId);
	const client = useClients().find((c) => c.id === kase?.fkClientID);
	const allTickets = useTickets();
	const icons = useIcons();
	const courts = useCourts();
	const companies = useAgentCompanies();
	const agents = useAgents();
	const settings = useProgramSettings()[0];
	const snapshots = useSnapShots();
	const payments = useSubPayments();

	const [selection, setSelection] = useState<Selection>(new Set());
	const [amounts, setAmounts] = useState<Record<string, number>>({});
	const [transferTo, setTransferTo] = useState<Key | null>(null);
	const [instructions, setInstructions] = useState("");
	const [worksheet, setWorksheet] = useState<string | null>(null);
	const [summary, setSummary] = useState<{
		title?: string;
		errors: FieldErrorRef[];
	}>({ errors: [] });
	const [fieldErr, setFieldErr] = useState<Record<string, string>>({});

	// BR-SUB-10: not deleted and no disposition. A ticket already given to another company can still be chosen.
	const selectable = allTickets.filter(
		(t) => t.fkTicketFileNumberID === caseId && !t.ynDeleted && !t.Disposition,
	);
	const selectedIds =
		selection === "all"
			? selectable.map((t) => t.id)
			: [...selection].map(String);
	const selected = selectable.filter((t) => selectedIds.includes(t.id));
	const amountOf = (t: Ticket): number =>
		t.id in amounts
			? (amounts[t.id] ?? Number.NaN)
			: (t.ReferralAmountToPay ?? Number.NaN);
	const companyName = (id?: string) =>
		companies.find((c) => c.id === id)?.CompanyName ?? "";

	const clientName = client
		? `${client.Lastname}${client.FirstName ? `, ${client.FirstName}` : ""}`
		: "";

	// BR-SUB-13: active, not deleted, and not the office's own company.
	const options = companies
		.filter(
			(c) =>
				!c.ynDeleted && c.ynIsActive && c.id !== settings?.fkCompanyInstallID,
		)
		.map((c) => {
			const contact = agents.find((a) => a.id === c.fkPrimaryContact)?.Name;
			return {
				id: c.id,
				label: contact ? `${c.CompanyName}, ${contact}` : c.CompanyName,
			};
		});

	const scope = new Set(
		(selected.length > 0 ? selected : selectable).map((t) => t.id),
	);
	const worksheets: WorksheetRow[] = snapshots
		.filter(
			(s) =>
				s.ReportCode === "sub-worksheet" &&
				!s.ynDeleted &&
				s.fkTicketID !== undefined &&
				scope.has(s.fkTicketID),
		)
		.sort(
			(a, b) =>
				b.DateCreated.localeCompare(a.DateCreated) || b.FileName - a.FileName,
		)
		.map((s) => ({
			id: s.id,
			pot: allTickets.find((t) => t.id === s.fkTicketID)?.POT ?? "",
			date: s.DateCreated,
			file: s.FileNameFull,
		}));

	const sameAgent =
		selected.length > 0 &&
		selected.every((t) => t.fkAgentID) &&
		new Set(selected.map((t) => t.fkAgentID)).size === 1;
	const noTickets = selectable.length === 0;
	const transferBlock = noTickets
		? "No ticket on this case can be transferred."
		: selected.length === 0 || transferTo === null
			? "Select at least one ticket and an agent company."
			: undefined;
	const reissueBlock = noTickets
		? "No ticket on this case can be transferred."
		: sameAgent
			? undefined
			: "Select tickets assigned to the same agent company.";
	const openBlock =
		worksheets.length === 0
			? "No worksheet has been saved for these tickets."
			: worksheet === null
				? "Select a saved worksheet first."
				: undefined;

	const setAmount = (id: string, v: number) => {
		setAmounts((a) => ({ ...a, [id]: v }));
		setFieldErr((e) => {
			if (!(amountField(id) in e)) return e;
			const { [amountField(id)]: _gone, ...rest } = e;
			return rest;
		});
	};

	/** BR-SUB-11: the worksheet fields every chosen ticket must have, listed per ticket. */
	const missing = (): FieldErrorRef[] =>
		selected.flatMap((t) => {
			const names = missingForWorksheet(t, kase ?? {});
			return names.length > 0
				? [{ field: amountField(t.id), label: `${t.POT}: ${names.join(", ")}` }]
				: [];
		});

	const user = { id: session?.id ?? "", name: session?.name ?? "" };
	const target = companies.find((c) => c.id === transferTo);

	const commit = () => {
		if (!target) return;
		transferTickets({
			tickets: selected.map((t) => {
				const a = amountOf(t);
				return {
					id: t.id,
					POT: t.POT,
					fee: Number.isFinite(a) ? a : undefined,
				};
			}),
			agentId: target.id,
			companyName: target.CompanyName,
			user,
		});
		toast.success("Transfer saved and worksheet generated");
		setSelection(new Set());
		setAmounts({});
		setWorksheet(null);
		setSummary({ errors: [] });
		setFieldErr({});
		// the new worksheet lines sit below the fold: bring them into view
		requestAnimationFrame(() =>
			document
				.querySelector('[data-testid="tbl-subcontracting-worksheets"]')
				?.scrollIntoView({ block: "nearest", behavior: "smooth" }),
		);
	};
	const queue = useWarningQueue(commit);

	const transfer = () => {
		if (!target) return;
		// VAL-CASE-04: a fee is not negative and has at most two decimals.
		const bad = selected.filter((t) => {
			const a = amountOf(t);
			return Number.isFinite(a) && !isValidFee(a);
		});
		if (bad.length > 0) {
			setFieldErr(
				Object.fromEntries(
					bad.map((t) => [amountField(t.id), msg("MSG_CASE_E11")]),
				),
			);
			setSummary({
				title: msg("MSG_CASE_E11"),
				errors: bad.map((t) => ({
					field: amountField(t.id),
					label: `${t.POT}: Sub-contract Amount`,
				})),
			});
			return;
		}
		const gaps = missing();
		if (gaps.length > 0) {
			setFieldErr({});
			setSummary({ errors: gaps });
			return;
		}
		setSummary({ errors: [] });
		setFieldErr({});
		const warnings: Warning[] = [];
		// BR-SUB-09: payments recorded for the company a ticket is leaving stay with that company.
		const leaving = selected.flatMap((t) =>
			t.fkAgentID && t.fkAgentID !== target.id
				? payments
						.filter(
							(p) =>
								p.fkTicketID === t.id &&
								p.fkAgentID === t.fkAgentID &&
								(paymentStatus(p) === "Unpaid" || paymentStatus(p) === "Paid"),
						)
						.map(
							(p) =>
								`${t.POT}: ${formatMoney(p.Amount)} · ${p.ChequeNumber || "No cheque"} · ${paymentStatus(p)}`,
						)
				: [],
		);
		if (leaving.length > 0)
			warnings.push({
				scope: "subcontracting-w03",
				title: "Payments Stay With the Current Agent",
				message: <W03Message items={leaving} />,
				confirmLabel: "Continue",
			});
		// BR-SUB-04: the new fee is below what was already paid to the company that receives the ticket.
		const below = selected.some((t) => {
			const a = amountOf(t);
			const lines: PayLine[] = payments
				.filter((p) => p.fkTicketID === t.id)
				.map((p) => ({
					fkAgentID: p.fkAgentID,
					Amount: p.Amount,
					status: paymentStatus(p),
				}));
			return Number.isFinite(a) && a < paidTo(lines, target.id);
		});
		if (below)
			warnings.push({
				scope: "subcontracting-w02",
				title: "Fee Below Amount Paid",
				message: msg("MSG_SUB_W02"),
				confirmLabel: "Save anyway",
			});
		queue.start(warnings);
	};

	const reissue = () => {
		const gaps = missing();
		if (gaps.length > 0) {
			setFieldErr({});
			setSummary({ errors: gaps });
			return;
		}
		setSummary({ errors: [] });
		const agentId = selected[0]?.fkAgentID;
		reissueWorksheet({
			tickets: selected.map((t) => ({ id: t.id, POT: t.POT })),
			companyName: companyName(agentId),
			user,
		});
		toast.success("Worksheet re-issued");
	};

	const copyNotes = () => {
		const blocks = selected
			.map((t) => `${t.POT}:\n${t.Notes ?? ""}`)
			.join("\n\n");
		if (!blocks) return;
		setInstructions((v) => (v.trim() ? `${v}\n\n${blocks}` : blocks));
	};

	const fileLabel = kase ? String(kase.FileNumber) : "";
	const breadcrumbs = [
		{ label: "Subcontracting", href: "/subcontracting" },
		...(kase
			? [
					{ label: `Case ${fileLabel}`, href: `/cases/${kase.id}` },
					{ label: "Sub Contracting" },
				]
			: [{ label: "Sub Contracting" }]),
	];

	if (!kase)
		return (
			<PageBody data-testid="page-subcontracting-case">
				<PageHeader
					breadcrumbs={breadcrumbs}
					className="pt-0"
					title="Sub Contracting"
				/>
				<EmptyState
					data-testid="subcontracting-case-missing"
					title="This case does not exist."
				/>
			</PageBody>
		);

	const ticketColumns: Column<Ticket>[] = [
		{
			id: "pot",
			name: "POT",
			width: 136,
			isRowHeader: true,
			render: (t) => <Mono>{t.POT}</Mono>,
		},
		{
			id: "icon",
			name: "ICON",
			width: 96,
			render: () => icons.find((i) => i.id === kase.fkIconID)?.ICON ?? "",
		},
		{
			id: "court",
			name: "Court",
			wrap: true,
			render: () =>
				courts.find((c) => c.id === kase.fkCourtID)?.CourtName ?? "",
		},
		{
			id: "court-date",
			name: "Court Date",
			width: 136,
			render: () => <DateCell value={kase["1stApp"]} />,
		},
		{
			id: "agent-company",
			name: "Agent Company",
			width: 248,
			render: (t) =>
				t.fkAgentID ? (
					<span className="block truncate" title={companyName(t.fkAgentID)}>
						<Link
							data-testid="subcontracting-case-link-payments"
							href={`/subcontracting?dialog=subcontracting-payments&ticket=${t.id}`}
						>
							{companyName(t.fkAgentID)}
						</Link>
					</span>
				) : null,
		},
		{
			id: "sub-contract-amount",
			name: "Sub-contract Amount",
			width: 192,
			align: "right",
			// A number field on the chosen rows only (Transfer uses those); the others show the saved number.
			render: (t) =>
				selectedIds.includes(t.id) ? (
					<NumberField
						className="[&>div:first-child]:sr-only"
						data-testid={amountField(t.id)}
						error={fieldErr[amountField(t.id)]}
						formatOptions={CAD}
						label="Sub-contract Amount"
						minValue={0}
						onChange={(v) => setAmount(t.id, v)}
						value={amountOf(t)}
					/>
				) : (
					<MoneyCell value={t.ReferralAmountToPay} />
				),
		},
	];

	const worksheetColumns: Column<WorksheetRow>[] = [
		{
			id: "ticket",
			name: "Ticket",
			width: 160,
			isRowHeader: true,
			render: (w) => <Mono>{w.pot}</Mono>,
		},
		{
			id: "generated",
			name: "Generated",
			width: 160,
			render: (w) => <DateCell value={w.date} />,
		},
		{ id: "file", name: "File", render: (w) => w.file },
	];

	return (
		<PageBody data-testid="page-subcontracting-case">
			<PageHeader
				breadcrumbs={breadcrumbs}
				className="pt-0"
				meta={
					<>
						<Mono>{fileLabel}</Mono> · {clientName}
					</>
				}
				more={[
					{
						id: "cancel",
						label: "Cancel",
						"data-testid": "subcontracting-case-btn-cancel",
						href: `/cases/${kase.id}`,
					},
					{
						id: "agent-companies",
						label: "Agent Companies",
						"data-testid": "subcontracting-case-btn-agent-companies",
						href: "/firm-setup/catalogs?catalog=agent-company",
					},
				]}
				moreTestId="subcontracting-case-btn-more"
				primary={
					<Button
						data-testid="subcontracting-case-btn-transfer"
						disabledReason={transferBlock}
						isDisabled={transferBlock !== undefined}
						onPress={transfer}
						variant="primary"
					>
						Transfer
					</Button>
				}
				secondary={[
					<Button
						data-testid="subcontracting-case-btn-reissue"
						disabledReason={reissueBlock}
						isDisabled={reissueBlock !== undefined}
						key="reissue"
						onPress={reissue}
						variant="secondary"
					>
						Re-issue
					</Button>,
					<Button
						data-testid="subcontracting-case-btn-open-worksheet"
						disabledReason={openBlock}
						isDisabled={openBlock !== undefined}
						key="open"
						onPress={() => openSnapshot(worksheet ?? undefined)}
						variant="secondary"
					>
						Open Worksheet
					</Button>,
				]}
				title="Sub Contracting"
			/>
			<form noValidate onSubmit={(e) => e.preventDefault()}>
				{summary.errors.length > 0 ? (
					<div className="mb-6">
						<ErrorSummary
							errors={summary.errors}
							scope="subcontracting-case"
							title={summary.title}
						/>
					</div>
				) : null}
				<FormSection title="Tickets">
					<FieldSpan span={6}>
						<p className="text-caption text-fg-muted -mt-1 mb-3">
							Select tickets, then choose Transfer To. Amounts can be edited on
							the selected rows.
						</p>
						<DataTable
							aria-label="Tickets"
							columns={ticketColumns}
							data-testid="tbl-subcontracting-tickets"
							dependencies={[amounts, selection, fieldErr]}
							empty={
								<EmptyState
									data-testid="subcontracting-tickets-empty"
									title="No ticket on this case can be transferred."
								/>
							}
							getRowId={(t) => t.id}
							onSelectionChange={setSelection}
							rowDataAttrs={(t) => ({
								"data-row": "sub-ticket",
								"data-pot": t.POT,
							})}
							rows={selectable}
							selectedKeys={selection}
							selectionMode="multiple"
						/>
					</FieldSpan>
				</FormSection>
				<FormSection title="Transfer">
					<FieldSpan span={3}>
						<Select
							data-testid={F.transferTo}
							description="Re-issue uses the company currently assigned."
							isRequired
							label="Transfer To"
							onChange={setTransferTo}
							options={options}
							value={transferTo}
						/>
					</FieldSpan>
					<FieldSpan span={6}>
						<TextField
							data-testid={F.instructions}
							label="Instructions/Facts"
							multiline
							onChange={setInstructions}
							rows={4}
							value={instructions}
						/>
						<div className="mt-3">
							<Button
								data-testid="subcontracting-case-btn-copy-notes"
								onPress={copyNotes}
								variant="secondary"
							>
								Copy Notes
							</Button>
						</div>
					</FieldSpan>
				</FormSection>
				<FormSection title="Saved Worksheets">
					<FieldSpan span={6}>
						<DataTable
							aria-label="Saved Worksheets"
							columns={worksheetColumns}
							data-testid="tbl-subcontracting-worksheets"
							dependencies={[worksheet]}
							empty={
								<EmptyState
									data-testid="subcontracting-worksheets-empty"
									title="No worksheet has been saved for these tickets."
								/>
							}
							getRowId={(w) => w.id}
							onSelectionChange={(keys) => {
								const next = keys === "all" ? [] : [...keys].map(String);
								setWorksheet(next.find((k) => k !== worksheet) ?? null);
							}}
							rowDataAttrs={(w) => ({
								"data-row": "sub-worksheet",
								"data-snapshot-id": w.id,
							})}
							rows={worksheets}
							selectedKeys={new Set(worksheet ? [worksheet] : [])}
							selectionMode="multiple"
						/>
					</FieldSpan>
				</FormSection>
			</form>
			{queue.dialog}
		</PageBody>
	);
}
