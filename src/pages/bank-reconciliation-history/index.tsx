"use client";

import { useMemo, useState } from "react";
import { historyRows, logAudit, useAuditEntries } from "@/entities/audit-entry";
import {
	type BankAccountReconciled,
	updateBankAccountReconciled,
	useBankAccountReconcileds,
} from "@/entities/bank-account-reconciled";
import { useClientTrustTransactions } from "@/entities/client-trust-transaction";
import { useClientTrustTransactionStatuses } from "@/entities/client-trust-transaction-status";
import { useClientTrustTransactionTickets } from "@/entities/client-trust-transaction-tickets";
import { useDepositTrusts } from "@/entities/deposit-trust";
import { usePaymentTypes } from "@/entities/payment-type";
import { useProgramSettings } from "@/entities/program-settings";
import {
	allSnapShots,
	createSnapShot,
	openSnapshot,
} from "@/entities/snap-shot";
import { useTickets } from "@/entities/ticket";
import { useUsers } from "@/entities/user";
import { formatMoney, localDate } from "@/shared/lib/format";
import { formatMonth, monthKey } from "@/shared/lib/reconcile";
import { useSession } from "@/shared/lib/session";
import { shortfallTickets, trustBalances } from "@/shared/lib/trust-balance";
import {
	Badge,
	Button,
	type Column,
	DataTable,
	Dialog,
	DialogBody,
	DialogFooter,
	EmptyState,
	HistoryDialog,
	type Key,
	MoneyCell,
	Mono,
	NoAccess,
	PageBody,
	PageHeader,
	type Selection,
	toast,
} from "@/shared/ui";
import {
	AccountSelect,
	useReconParams,
} from "@/widgets/bank-reconciliation-core";

const SLUG = "bank-reconciliation-history";
const SELECT_ONE = "Select one reconciliation first.";

const monthOf = (r: BankAccountReconciled) =>
	formatMonth(monthKey(r.DateReconciledFrom));
const saved = (r: BankAccountReconciled) =>
	Boolean(r.fkSnapshotReconcileID && r.fkSnapshotOutstandingID);

/** Reconciliations (SCR-BNK-03): the closed months of one trust account, their stored numbers and reports. ROLE-ADMIN only. */
export default function BankReconciliationHistoryPage() {
	const session = useSession();
	const role = session?.role;
	const { accounts, account, accountId, setAccount } = useReconParams();
	const closed = useBankAccountReconcileds();
	const audit = useAuditEntries();
	const users = useUsers();
	const tickets = useTickets();
	const entries = useClientTrustTransactions();
	const entryTickets = useClientTrustTransactionTickets();
	const statuses = useClientTrustTransactionStatuses();
	const paymentTypes = usePaymentTypes();
	const deposits = useDepositTrusts();
	const [settings] = useProgramSettings();
	const [selected, setSelected] = useState<Selection>(new Set<Key>());
	const [reports, setReports] = useState<string | undefined>();
	const [listingFor, setListingFor] = useState<string | undefined>();
	const [history, setHistory] = useState<string | undefined>();

	const rows = useMemo(
		() =>
			closed
				.filter((c) => c.fkBankAccountID === accountId)
				.sort((a, b) => b.DateReconciledTo.localeCompare(a.DateReconciledTo)),
		[closed, accountId],
	);
	const one =
		selected !== "all" && selected.size === 1
			? rows.find((r) => r.id === [...selected][0])
			: undefined;
	const reportsRow = rows.find((r) => r.id === reports);
	const historyRow = rows.find((r) => r.id === history);
	const historyData = useMemo(
		() =>
			historyRow
				? historyRows(audit, {
						entity: "BankAccountReconciled",
						recordIds: [historyRow.id],
						userName: (id) => users.find((u) => u.id === id)?.FullName ?? "",
					})
				: [],
		[historyRow, audit, users],
	);

	// DOC-BNK-03 is generated each time it is opened, as at the end of the month (shortfall = book balance below zero).
	const shortfall = useMemo(() => {
		const row = rows.find((r) => r.id === listingFor);
		if (!row) return undefined;
		const balances = trustBalances({
			entries,
			entryTickets,
			statuses,
			paymentTypes,
			deposits,
			daysChequeClears: settings?.DaysChequeClears ?? 0,
			today: localDate(),
			asAt: row.DateReconciledTo,
		});
		return shortfallTickets(balances).map((id) => ({
			pot: tickets.find((t) => t.id === id)?.POT ?? id,
			book: balances.get(id)?.book ?? 0,
		}));
	}, [
		rows,
		listingFor,
		entries,
		entryTickets,
		statuses,
		paymentTypes,
		deposits,
		settings,
		tickets,
	]);

	if (role !== "ROLE-ADMIN")
		return (
			<PageBody data-testid={`page-${SLUG}`}>
				<PageHeader className="pt-0" title="Reconciliations" />
				<NoAccess backHref="/" backLabel="Back to Today" />
			</PageBody>
		);

	const regenerate = (row: BankAccountReconciled) => {
		const month = monthKey(row.DateReconciledFrom);
		const now = new Date();
		const base = Math.max(0, ...allSnapShots().map((s) => s.FileName));
		const stamp = {
			DateCreated: localDate(now),
			TimeCreated: `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`,
			ynIsPDF: true,
			ynArchived: false,
			fkUserID: session?.id ?? "",
			ynDeleted: false,
		};
		const patch: Partial<BankAccountReconciled> = {};
		let n = 0;
		if (!row.fkSnapshotReconcileID)
			patch.fkSnapshotReconcileID = createSnapShot({
				FileName: base + ++n,
				FileNameFull: `bank-reconciliation-${month}.pdf`,
				ReportName: "Bank Reconciliation Report",
				ReportCode: "bank-reconcile-monthly",
				...stamp,
			}).id;
		if (!row.fkSnapshotOutstandingID)
			patch.fkSnapshotOutstandingID = createSnapShot({
				FileName: base + ++n,
				FileNameFull: `bank-outstanding-${month}.pdf`,
				ReportName: "Outstanding Items Report",
				ReportCode: "bank-reconcile-outstanding",
				...stamp,
			}).id;
		updateBankAccountReconciled(row.id, patch);
		logAudit({
			entity: "BankAccountReconciled",
			recordId: row.id,
			action: "Updated",
			field: "Reports",
			newValue: "Regenerated",
			userId: session?.id ?? "",
		});
		toast.success("Report regenerated");
	};

	const openReports = (row: BankAccountReconciled) => {
		setListingFor(undefined);
		setReports(row.id);
	};
	const pick = (row: BankAccountReconciled) =>
		setSelected(new Set<Key>([row.id]));

	const columns: Column<BankAccountReconciled>[] = [
		{
			id: "month",
			name: "Month",
			isRowHeader: true,
			render: (r) => monthOf(r),
		},
		{
			id: "balance",
			name: "Balance on Statement",
			headerWrap: true,
			width: 146,
			align: "right",
			render: (r) => <MoneyCell value={r.BalanceOnStatement} />,
		},
		{
			id: "cheques",
			name: "Outstanding Cheques",
			headerWrap: true,
			width: 140,
			align: "right",
			render: (r) => <MoneyCell value={r.OutstandingCheques} />,
		},
		{
			id: "deposits",
			name: "Outstanding Deposits",
			headerWrap: true,
			width: 140,
			align: "right",
			render: (r) => <MoneyCell value={r.OutstandingDeposits} />,
		},
		{
			id: "errors",
			name: "Bank Errors",
			headerWrap: true,
			width: 100,
			align: "right",
			render: (r) => <MoneyCell value={r.BankErrors} />,
		},
		{
			id: "reconciled",
			name: "Reconciled Balance",
			headerWrap: true,
			width: 136,
			align: "right",
			render: (r) => <MoneyCell value={r.ReconciledBalance} />,
		},
		{
			id: "liabilities",
			name: "Trust Liabilities",
			headerWrap: true,
			width: 112,
			align: "right",
			render: (r) => <MoneyCell value={r.TrustLiabilities} />,
		},
		{
			id: "reports",
			name: "Reports",
			width: 92,
			render: (r) =>
				saved(r) ? (
					<Badge tone="open">Saved</Badge>
				) : (
					<Badge tone="warning">Not saved</Badge>
				),
		},
	];

	const canRegenerate = Boolean(one && !saved(one));
	const listingRow = reportsRow
		? [
				{
					id: "reconcile",
					label: "Reconciliation Report",
					snapshot: reportsRow.fkSnapshotReconcileID,
				},
				{
					id: "outstanding",
					label: "Outstanding Report",
					snapshot: reportsRow.fkSnapshotOutstandingID,
				},
			]
		: [];

	return (
		<PageBody data-testid={`page-${SLUG}`} fill>
			<PageHeader
				breadcrumbs={[
					{
						label: "Monthly Account Reconciliation",
						href: `/bank-reconciliation?account=${accountId}`,
					},
					{ label: "Reconciliations" },
				]}
				className="pt-0"
				primary={
					<Button
						data-testid={`${SLUG}-btn-view-print`}
						disabledReason={SELECT_ONE}
						isDisabled={!one}
						onPress={() => one && openReports(one)}
						variant="primary"
					>
						View/Print Selected Reconciliation Record
					</Button>
				}
				secondary={[
					<Button
						data-testid={`${SLUG}-btn-regenerate`}
						disabledReason={
							one ? "Both reports are already saved." : SELECT_ONE
						}
						isDisabled={!canRegenerate}
						key="regenerate"
						onPress={() => one && regenerate(one)}
					>
						Regenerate Report
					</Button>,
					<Button
						data-testid={`${SLUG}-btn-history`}
						disabledReason={SELECT_ONE}
						isDisabled={!one}
						key="history"
						onPress={() => one && setHistory(one.id)}
					>
						View Change History
					</Button>,
				]}
				title="Reconciliations"
			>
				<div className="mt-5 w-72">
					<AccountSelect
						accounts={accounts}
						data-testid={`select-${SLUG}-account`}
						onChange={(id) => {
							setSelected(new Set<Key>());
							setAccount(id);
						}}
						value={accountId}
					/>
				</div>
			</PageHeader>
			<DataTable
				aria-label="Reconciliations"
				columns={columns}
				data-testid={`tbl-${SLUG}-records`}
				empty={
					<EmptyState
						data-testid={`${SLUG}-empty`}
						title="No months have been reconciled for this account."
					/>
				}
				fillHeight
				getRowId={(r) => r.id}
				onRowAction={pick}
				onSelectionChange={setSelected}
				rowActions={[
					{
						id: "open-reports",
						label: "Open Reports",
						onAction: openReports,
						"data-testid": `${SLUG}-btn-open-reports`,
					},
					{
						id: "regenerate",
						label: "Regenerate Report",
						isHidden: saved,
						onAction: regenerate,
						"data-testid": `${SLUG}-btn-regenerate-row`,
					},
					{
						id: "history",
						label: "View Change History",
						onAction: (r) => setHistory(r.id),
						"data-testid": `${SLUG}-btn-history-row`,
					},
				]}
				rowDataAttrs={(r) => ({
					"data-row": "reconciliation",
					"data-month": monthKey(r.DateReconciledFrom),
				})}
				rows={rows}
				selectedKeys={selected}
				selectionMode="multiple"
			/>

			<Dialog
				data-testid="dlg-bank-reconciliation-reports"
				isOpen={Boolean(reportsRow)}
				onOpenChange={(o) => {
					if (!o) setReports(undefined);
				}}
				slug="bank-reconciliation-reports"
				title={`Reports: ${reportsRow ? monthOf(reportsRow) : ""}`}
			>
				<DialogBody slug="bank-reconciliation-reports">
					<p className="text-body text-fg-muted mb-4">
						{account?.AccountName ?? ""}
						{reportsRow
							? ` · Reconciled balance ${formatMoney(reportsRow.ReconciledBalance)}`
							: ""}
					</p>
					<ul className="divide-line border-line divide-y border-y">
						{[
							...listingRow,
							{ id: "listing", label: "Reconciliation Listing", snapshot: "" },
						].map((d) => (
							<li
								className="flex min-h-14 items-center justify-between gap-4 py-2"
								data-report={d.id}
								data-row="report"
								key={d.id}
							>
								<div className="flex items-center gap-3">
									<span className="text-body text-fg">{d.label}</span>
									{d.id === "listing" ? (
										<Badge tone="neutral">Generated on open</Badge>
									) : d.snapshot ? (
										<Badge tone="open">Saved</Badge>
									) : (
										<Badge tone="warning">Not saved</Badge>
									)}
								</div>
								<Button
									data-testid={`${SLUG}-btn-open-${d.id}`}
									disabledReason="This report is not saved. Use Regenerate Report."
									isDisabled={d.id !== "listing" && !d.snapshot}
									onPress={() => {
										if (d.id === "listing") {
											setListingFor(reportsRow?.id);
											toast.info("Reconciliation Listing generated");
										} else openSnapshot(d.snapshot);
									}}
									size="sm"
								>
									Open
								</Button>
							</li>
						))}
					</ul>
					{listingFor && shortfall ? (
						<div className="mt-5" data-testid={`${SLUG}-shortfall`}>
							<h3 className="text-body text-fg mb-2 font-semibold">
								Trust shortfall
							</h3>
							{shortfall.length === 0 ? (
								<p className="text-body text-fg-muted">None</p>
							) : (
								<ul className="text-body flex flex-col gap-1">
									{shortfall.map((s) => (
										<li className="flex justify-between gap-4" key={s.pot}>
											<Mono>{s.pot}</Mono>
											<span className="text-danger tabular-nums">
												{formatMoney(s.book)}
											</span>
										</li>
									))}
								</ul>
							)}
						</div>
					) : null}
				</DialogBody>
				<DialogFooter>
					{reportsRow && !saved(reportsRow) ? (
						<Button
							data-testid={`${SLUG}-btn-regenerate-dialog`}
							onPress={() => regenerate(reportsRow)}
						>
							Regenerate Report
						</Button>
					) : null}
					<Button
						data-testid="bank-reconciliation-reports-btn-close"
						onPress={() => setReports(undefined)}
					>
						Close
					</Button>
				</DialogFooter>
			</Dialog>
			<HistoryDialog
				isOpen={Boolean(historyRow)}
				onOpenChange={(o) => {
					if (!o) setHistory(undefined);
				}}
				rows={historyData}
				slug="bank-reconciliation-history-changes"
				title={`Change History: ${historyRow ? monthOf(historyRow) : ""}`}
			/>
		</PageBody>
	);
}
