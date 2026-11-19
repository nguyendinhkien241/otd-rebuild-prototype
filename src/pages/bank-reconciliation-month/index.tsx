"use client";

import { Plus } from "lucide-react";
import { useRouter } from "next/navigation";
import { type ReactNode, useEffect, useRef, useState } from "react";
import { logAudit } from "@/entities/audit-entry";
import { updateBankTransaction } from "@/entities/bank-transaction";
import { BankReconciliationAdjustmentDialog } from "@/features/bank-reconciliation-adjustment";
import { formatDate, formatMoney } from "@/shared/lib/format";
import { msg } from "@/shared/lib/messages";
import { formatMonth } from "@/shared/lib/reconcile";
import { useSession } from "@/shared/lib/session";
import { useDialogParam } from "@/shared/lib/use-dialog-param";
import {
	Badge,
	Banner,
	Button,
	CAD,
	type Column,
	DataField,
	DataTable,
	DateCell,
	EmptyState,
	FieldSpan,
	Link,
	MoneyCell,
	Mono,
	NoAccess,
	NumberField,
	PageBody,
	PageHeader,
	ReasonDialog,
	SummaryStrip,
	Tab,
	TabList,
	TabPanel,
	Tabs,
	toast,
} from "@/shared/ui";
import {
	AccountSelect,
	type ChequeRow,
	type DepositRow,
	type ErrorRow,
	MonthSelect,
	useReconcileView,
	useReconParams,
} from "@/widgets/bank-reconciliation-core";

const SLUG = "bank-reconciliation-month";
const DEPOSIT_LINK =
	"/trust-accounting/deposits?dialog=trust-accounting-deposit";

interface Failure {
	code: string;
	message: string;
	/** Signature of the numbers the failure was raised on. */
	sig: string;
}

/** Monthly Account Reconciliation (SCR-BNK-01): the six numbers of one trust account and month, the tables that feed
 *  them, and "Reconcile" to close the month. ROLE-ADMIN only. */
export default function BankReconciliationMonthPage() {
	const role = useSession()?.role;
	const router = useRouter();
	const { accounts, account, accountId, month, setAccount, setMonth } =
		useReconParams();
	const view = useReconcileView(accountId, month);
	const dialog = useDialogParam("bank-reconciliation-adjustment", {
		clear: [],
	});
	const session = useSession();
	const [balances, setBalances] = useState<Record<string, number>>({});
	const [tab, setTab] = useState("cheques");
	const [rawFailure, setFailure] = useState<Failure | undefined>();
	const [deleting, setDeleting] = useState<ErrorRow | undefined>();
	const banner = useRef<HTMLDivElement>(null);

	const key = `${accountId}|${month}`;
	const typed = balances[key];
	const open = view.state === "open";
	const closedMonth = view.state === "closed";
	const showWork = open || closedMonth;
	const balance = closedMonth
		? view.closedRecord?.BalanceOnStatement
		: typed === undefined || Number.isNaN(typed)
			? undefined
			: typed;
	const result = view.compute(balance);
	// A failure describes the numbers it was raised on: when any of them changes (balance, mark, adjustment) it goes.
	const sig = result
		? [
				balance ?? "",
				result.OutstandingCheques,
				result.OutstandingDeposits,
				result.BankErrors,
				result.TrustLiabilities,
			].join("|")
		: "";
	const failure = rawFailure?.sig === sig ? rawFailure : undefined;

	// A failure belongs to the month it was raised in; moving on clears it.
	// biome-ignore lint/correctness/useExhaustiveDependencies: reset on account or month change only
	useEffect(() => setFailure(undefined), [accountId, month]);
	useEffect(() => {
		if (failure && failure.code !== "MSG_BNK_E11") banner.current?.focus();
	}, [failure]);

	if (role !== "ROLE-ADMIN")
		return (
			<PageBody data-testid={`page-${SLUG}`}>
				<PageHeader className="pt-0" title="Monthly Account Reconciliation" />
				<NoAccess backHref="/" backLabel="Back to Today" />
			</PageBody>
		);

	const reconcile = () => {
		const out = view.closeMonth(balance);
		if (out.ok) {
			setFailure(undefined);
			setMonth(out.nextMonth);
			return;
		}
		setFailure({ code: out.code, message: out.message, sig });
	};

	const reconcileReason = !view.hasCutoff
		? "Set the cut-off date first."
		: "This month cannot be reconciled.";
	const goHistory = () =>
		router.push(`/bank-reconciliation/history?account=${accountId}`);
	const goCutOff = () =>
		router.push(`/bank-reconciliation/cut-off?account=${accountId}`);

	const statusBadge = (cleared: boolean, doneLabel: string) =>
		cleared ? (
			<Badge tone="open">{doneLabel}</Badge>
		) : (
			<Badge tone="warning">Outstanding</Badge>
		);

	const chequeColumns: Column<ChequeRow>[] = [
		{
			id: "voucher",
			name: "Voucher #",
			width: 112,
			isRowHeader: true,
			render: (r) => <Mono>{r.voucher}</Mono>,
		},
		{
			id: "date",
			name: "Date",
			width: 136,
			render: (r) => <DateCell value={r.date} />,
		},
		{
			id: "payee",
			name: "Payee / Cheque #",
			wrap: true,
			render: (r) => r.payee,
		},
		{
			id: "amount",
			name: "Amount",
			width: 128,
			align: "right",
			render: (r) => <MoneyCell value={r.amount} />,
		},
		{
			id: "status",
			name: "Status",
			width: 120,
			render: (r) => statusBadge(r.cleared, "Cleared"),
		},
		{
			id: "action",
			name: "Action",
			width: 144,
			render: (r) =>
				open ? (
					<Button
						className="w-32"
						data-testid={`${SLUG}-btn-mark-${r.id}`}
						onPress={() => view.markCheque(r, !r.cleared)}
						size="sm"
						variant="ghost"
					>
						{r.cleared ? "Unmark" : "Mark Cleared"}
					</Button>
				) : null,
		},
	];

	const depositColumns: Column<DepositRow>[] = [
		{
			id: "deposit",
			name: "Deposit #",
			width: 112,
			isRowHeader: true,
			render: (r) => <Mono>{r.number}</Mono>,
		},
		{
			id: "date",
			name: "Date",
			width: 136,
			render: (r) => <DateCell value={r.date} />,
		},
		{
			id: "description",
			name: "Description",
			wrap: true,
			render: (r) => r.description,
		},
		{
			id: "amount",
			name: "Amount",
			width: 128,
			align: "right",
			render: (r) => <MoneyCell value={r.amount} />,
		},
		{
			id: "status",
			name: "Status",
			width: 136,
			render: (r) =>
				r.status === "Not deposited" ? (
					<Badge tone="neutral">Not deposited</Badge>
				) : (
					statusBadge(r.status === "Reconciled", "Reconciled")
				),
		},
		{
			id: "action",
			name: "Action",
			width: 168,
			render: (r) =>
				r.kind === "unfiled" ? (
					<Link
						data-testid={`${SLUG}-link-create-deposit-${r.id}`}
						href={DEPOSIT_LINK}
					>
						Create the deposit
					</Link>
				) : open ? (
					<Button
						className="w-36"
						data-testid={`${SLUG}-btn-mark-${r.id}`}
						onPress={() => view.markDeposit(r, r.status === "Outstanding")}
						size="sm"
						variant="ghost"
					>
						{r.status === "Reconciled" ? "Unmark" : "Mark Reconciled"}
					</Button>
				) : null,
		},
	];

	const errorColumns: Column<ErrorRow>[] = [
		{
			id: "date",
			name: "Date",
			width: 136,
			isRowHeader: true,
			render: (r) => <DateCell value={r.date} />,
		},
		{ id: "notes", name: "Notes", wrap: true, render: (r) => r.notes },
		{
			id: "amount",
			name: "Amount",
			width: 128,
			align: "right",
			render: (r) => <MoneyCell value={r.amount} />,
		},
		{
			id: "enteredBy",
			name: "Entered By",
			width: 176,
			render: (r) => r.enteredBy,
		},
	];

	const outstandingCheques = view.tables.cheques.filter((r) => !r.cleared);
	const outstandingDeposits = view.tables.deposits.filter(
		(r) => r.status !== "Reconciled",
	);
	const unfiled = view.tables.deposits.some((r) => r.kind === "unfiled");
	const sum = (rows: { amount: number }[]) =>
		rows.reduce((s, r) => s + r.amount, 0);

	const total = (id: string, value: number, note?: ReactNode) => (
		<div className="border-line flex items-center justify-between gap-6 border-b px-6 py-3">
			<p
				className="text-body text-fg font-medium"
				data-testid={`${SLUG}-total-${id}`}
			>
				Total: <span className="tabular-nums">{formatMoney(value)}</span>
			</p>
			{note}
		</div>
	);

	const diff = result?.Difference;
	const stateBanner = (() => {
		if (view.state === "no-cutoff")
			return (
				<Banner
					action={
						<Button
							data-testid={`${SLUG}-btn-set-cut-off`}
							onPress={goCutOff}
							size="sm"
						>
							Set cut-off date
						</Button>
					}
					data-testid={`banner-${SLUG}-cut-off`}
					tone="danger"
				>
					{msg("MSG_BNK_E03")}
				</Banner>
			);
		if (view.state === "invalid" && view.waiting)
			// Nothing is wrong: the next month has not ended yet (for example right after closing the previous one).
			return (
				<Banner
					action={
						<Button
							data-testid={`${SLUG}-btn-view-reconciliations`}
							onPress={goHistory}
							size="sm"
						>
							View reconciliation
						</Button>
					}
					data-testid={`banner-${SLUG}-waiting`}
					tone="info"
				>
					{view.lastClosedMonth
						? `All months through ${formatMonth(view.lastClosedMonth)} are reconciled. ${formatMonth(month)} can be reconciled after it ends.`
						: `${formatMonth(month)} can be reconciled after it ends.`}
				</Banner>
			);
		if (view.state === "invalid")
			return (
				<Banner
					action={
						view.next && view.next !== month ? (
							<Button
								data-testid={`${SLUG}-btn-go-next`}
								onPress={() => view.next && setMonth(view.next)}
								size="sm"
							>
								{`Select ${formatMonth(view.next)}`}
							</Button>
						) : undefined
					}
					data-testid={`banner-${SLUG}-month`}
					tone="danger"
				>
					{view.e02}
				</Banner>
			);
		if (closedMonth)
			return (
				<Banner
					action={
						<Button
							data-testid={`${SLUG}-btn-view-reconciliation`}
							onPress={goHistory}
							size="sm"
						>
							View reconciliation
						</Button>
					}
					data-testid={`banner-${SLUG}-closed`}
					tone="info"
				>
					{msg("MSG_BNK_E10")}
				</Banner>
			);
		return null;
	})();
	const showWarn = Boolean(view.warnMonth) && !failure;

	return (
		<PageBody data-testid={`page-${SLUG}`}>
			<PageHeader
				className="pt-0"
				more={[
					{
						id: "cut-off",
						label: "Cut-off Date",
						onAction: goCutOff,
						isDisabled: !account,
						disabledReason: "No trust account is available.",
						"data-testid": `${SLUG}-btn-cut-off`,
					},
				]}
				moreTestId={`${SLUG}-btn-more`}
				primary={
					<Button
						data-testid={`${SLUG}-btn-reconcile`}
						disabledReason={reconcileReason}
						isDisabled={!open}
						onPress={reconcile}
						variant="primary"
					>
						Reconcile
					</Button>
				}
				secondary={[
					<Button
						data-testid={`${SLUG}-btn-new-adjustment`}
						disabledReason="This month cannot take new changes."
						isDisabled={!open}
						key="new"
						onPress={() => dialog.openWith({ account: accountId, month })}
					>
						<Plus aria-hidden="true" className="-ml-1 size-4" strokeWidth={2} />
						New Bank Error/Adjustment
					</Button>,
					<Button
						data-testid={`${SLUG}-btn-reconciliations`}
						isDisabled={!account}
						key="history"
						onPress={goHistory}
					>
						Reconciliations
					</Button>,
				]}
				title="Monthly Account Reconciliation"
			>
				<div className="mt-5 flex flex-wrap items-start gap-4">
					<div className="w-72">
						<AccountSelect
							accounts={accounts}
							data-testid={`select-${SLUG}-account`}
							onChange={setAccount}
							value={accountId}
						/>
					</div>
					<div className="w-64">
						<MonthSelect
							account={account}
							data-testid={`select-${SLUG}-month`}
							onChange={setMonth}
							value={month}
						/>
					</div>
				</div>
			</PageHeader>

			<div className="flex flex-col gap-4">
				{failure && failure.code !== "MSG_BNK_E11" ? (
					<div className="outline-none" ref={banner} tabIndex={-1}>
						<Banner
							data-testid={`banner-${SLUG}-error`}
							role="alert"
							tone="danger"
						>
							{failure.message}
						</Banner>
					</div>
				) : null}
				{stateBanner}
				{showWarn && view.warnMonth ? (
					<Banner data-testid={`banner-${SLUG}-overdue`} tone="warning">
						{msg("MSG_BNK_W01", { thang: formatMonth(view.warnMonth) })}
					</Banner>
				) : null}

				{showWork ? (
					<>
						<div className="grid grid-cols-[minmax(0,1fr)_minmax(0,3fr)] items-start gap-4">
							<form
								className="min-w-0"
								noValidate
								onSubmit={(e) => {
									e.preventDefault();
									if (open) reconcile();
								}}
							>
								<FieldSpan span={6}>
									<NumberField
										data-testid={`input-${SLUG}-balance-on-statement`}
										error={
											failure?.code === "MSG_BNK_E11"
												? failure.message
												: undefined
										}
										formatOptions={CAD}
										isInvalid={failure?.code === "MSG_BNK_E11"}
										isReadOnly={closedMonth}
										isRequired={!closedMonth}
										label="Balance on Statement"
										onChange={(v) => {
											setBalances((b) => ({ ...b, [key]: v }));
											if (failure?.code === "MSG_BNK_E11")
												setFailure(undefined);
										}}
										placeholder="Enter statement balance"
										value={balance ?? Number.NaN}
									/>
								</FieldSpan>
							</form>

							<SummaryStrip
								data-testid={`pnl-${SLUG}-summary`}
								items={[
									{
										id: "reconciled-balance",
										label: "Reconciled Balance",
										hint:
											result?.ReconciledBalance === undefined
												? "Enter the statement balance"
												: undefined,
										value:
											result?.ReconciledBalance === undefined
												? ""
												: formatMoney(result.ReconciledBalance),
									},
									{
										id: "trust-liabilities",
										label: "Trust Liabilities",
										value: result ? formatMoney(result.TrustLiabilities) : "",
									},
									{
										id: "difference",
										label: "Difference",
										hint:
											diff === undefined
												? "Enter the statement balance"
												: undefined,
										value: diff === undefined ? "" : formatMoney(diff),
										tone:
											diff === undefined
												? "default"
												: Math.abs(diff) < 0.005
													? "success"
													: "danger",
									},
								]}
							/>
						</div>

						<section
							aria-label="Calculation"
							data-testid={`pnl-${SLUG}-figures-calculation`}
						>
							<dl className="grid grid-cols-3 gap-x-6">
								<DataField label="Outstanding Cheques">
									{result ? formatMoney(result.OutstandingCheques) : ""}
								</DataField>
								<DataField label="Outstanding Deposits">
									{result ? formatMoney(result.OutstandingDeposits) : ""}
								</DataField>
								<DataField label="Bank Errors">
									{result ? formatMoney(result.BankErrors) : ""}
								</DataField>
							</dl>
							<p className="text-caption text-fg-muted mt-3">
								Balance on Statement, less Outstanding Cheques, plus Outstanding
								Deposits, plus Bank Errors, equals Reconciled Balance. It must
								equal Trust Liabilities.
							</p>
						</section>

						<Tabs
							data-testid={`${SLUG}-tabs`}
							onSelectionChange={(k) => setTab(String(k))}
							selectedKey={tab}
							variant="card"
						>
							<TabList aria-label="Reconciliation sections">
								<Tab
									count={view.tables.cheques.length}
									data-testid={`${SLUG}-tab-cheques`}
									id="cheques"
								>
									Outstanding Trust Cheques
								</Tab>
								<Tab
									count={view.tables.deposits.length}
									data-testid={`${SLUG}-tab-deposits`}
									id="deposits"
								>
									Outstanding Deposits
								</Tab>
								<Tab
									count={view.tables.errors.length}
									data-testid={`${SLUG}-tab-errors`}
									id="errors"
								>
									Bank Errors and Adjustments
								</Tab>
							</TabList>
							<TabPanel id="cheques">
								{total("cheques", sum(outstandingCheques))}
								<DataTable
									aria-label="Outstanding Trust Cheques"
									columns={chequeColumns}
									data-testid={`tbl-${SLUG}-cheques`}
									dependencies={[open]}
									empty={
										<EmptyState
											data-testid={`${SLUG}-cheques-empty`}
											title="No outstanding cheques."
										/>
									}
									getRowId={(r) => r.id}
									rowDataAttrs={(r) => ({
										"data-row": "trust-cheque",
										"data-voucher": r.voucher,
									})}
									rows={view.tables.cheques}
								/>
							</TabPanel>
							<TabPanel id="deposits">
								{total(
									"deposits",
									sum(outstandingDeposits),
									unfiled ? (
										<p className="text-caption text-fg-muted max-w-xl text-right">
											{msg("MSG_BNK_I01")}
										</p>
									) : null,
								)}
								<DataTable
									aria-label="Outstanding Deposits list"
									columns={depositColumns}
									data-testid={`tbl-${SLUG}-deposits`}
									dependencies={[open]}
									empty={
										<EmptyState
											data-testid={`${SLUG}-deposits-empty`}
											title="No outstanding deposits."
										/>
									}
									getRowId={(r) => r.id}
									rowDataAttrs={(r) => ({
										"data-row": "trust-deposit",
										"data-deposit-number": r.number,
									})}
									rows={view.tables.deposits}
								/>
							</TabPanel>
							<TabPanel id="errors">
								{total("errors", sum(view.tables.errors))}
								<DataTable
									aria-label="Bank Errors and Adjustments"
									columns={errorColumns}
									data-testid={`tbl-${SLUG}-errors`}
									empty={
										<EmptyState
											data-testid={`${SLUG}-errors-empty`}
											title="No bank errors or adjustments this month."
										/>
									}
									getRowId={(r) => r.id}
									rowActions={[
										{
											id: "delete",
											label: "Delete",
											danger: true,
											isDisabled: () => !open,
											disabledReason: () =>
												"This month cannot take new changes.",
											onAction: (r) => setDeleting(r),
											"data-testid": `${SLUG}-btn-delete`,
										},
									]}
									rowDataAttrs={(r) => ({
										"data-row": "bank-adjustment",
										"data-transaction-id": r.id,
									})}
									rows={view.tables.errors}
								/>
							</TabPanel>
						</Tabs>
					</>
				) : null}
			</div>

			<BankReconciliationAdjustmentDialog />
			<ReasonDialog
				confirmLabel="Delete Adjustment"
				isOpen={deleting !== undefined}
				message={
					deleting
						? `${account?.AccountName ?? ""} · ${formatDate(deleting.date)} · ${formatMoney(deleting.amount)}`
						: undefined
				}
				onConfirm={(reason) => {
					if (!deleting) return;
					if (!open) {
						toast.error("This month cannot take new changes.");
						return;
					}
					updateBankTransaction(deleting.id, { ynDeleted: true });
					logAudit({
						entity: "BankTransaction",
						recordId: deleting.id,
						action: "Soft-deleted",
						reason,
						userId: session?.id ?? "",
					});
					toast.success("Adjustment deleted");
				}}
				onOpenChange={(o) => {
					if (!o) setDeleting(undefined);
				}}
				slug="bank-reconciliation-delete-adjustment"
				title={`Delete Adjustment: ${deleting ? formatDate(deleting.date) : ""}`}
				tone="danger"
			/>
		</PageBody>
	);
}
