"use client";

import { Plus } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { useMemo, useState } from "react";
import { historyRows, logAudit, useAuditEntries } from "@/entities/audit-entry";
import { useBankAccounts } from "@/entities/bank-account";
import { useBankTypes } from "@/entities/bank-type";
import { useClients } from "@/entities/client";
import {
	type Deposit,
	DepositDepositKindLabels,
	useDeposits,
} from "@/entities/deposit";
import { useDepositLines } from "@/entities/deposit-line";
import { useOffices } from "@/entities/office";
import { usePayments } from "@/entities/payment";
import {
	type PaymentCheques,
	updatePaymentCheques,
	usePaymentCheques,
} from "@/entities/payment-cheques";
import { usePaymentTypes } from "@/entities/payment-type";
import { openSnapshot } from "@/entities/snap-shot";
import { useUsers } from "@/entities/user";
import { PaymentsDepositDialog } from "@/features/payments-deposit";
import { formatMoney, localDate } from "@/shared/lib/format";
import { useSession } from "@/shared/lib/session";
import { useDialogParam } from "@/shared/lib/use-dialog-param";
import {
	Badge,
	Button,
	type Column,
	DataTable,
	DateCell,
	DateRangePicker,
	type DateRangePickerProps,
	Dialog,
	DialogBody,
	DialogFooter,
	EmptyState,
	FilterBar,
	HistoryDialog,
	Link,
	MoneyCell,
	Mono,
	NoAccess,
	PageBody,
	PageHeader,
	ReasonDialog,
	Select,
	type SortDescriptor,
	toast,
} from "@/shared/ui";

type DateRange = NonNullable<DateRangePickerProps["value"]>;
const ALL = "all";

interface DepositRow {
	id: string;
	deposit: Deposit;
	number: number;
	date: string;
	kind: Deposit["DepositKind"];
	account: string;
	office: string;
	breakdown: string;
}

interface LineRow {
	id: string;
	/** "line" = DepositLine of a receipt; "other" = PaymentCheques (Other Payment or trust cheque). */
	source: "line" | "other";
	description: string;
	typeLabel: string;
	amount: number;
	isVoid: boolean;
	cheque?: PaymentCheques;
}

function breakdownOf(d: Deposit): string {
	const items: [string, number][] = [
		["Cash", d.CashAmount],
		["Cheque", d.ChequeAmount],
		["Visa", d.VisaAmount],
		["M/C", d.McAmount],
		["Amex", d.AmexAmount],
		["Debit", d.DebitAmount],
		["Other", d.OtherAmount],
	];
	return items
		.filter(([, v]) => v > 0)
		.map(([label, v]) => `${label} ${formatMoney(v)}`)
		.join(" · ");
}

/** Deposits issued from the general account (SCR-PAY-07). ROLE-ADMIN. */
export default function PaymentsDepositsPage() {
	const session = useSession();
	const userId = session?.id ?? "";
	const isAdmin = session?.role === "ROLE-ADMIN";
	const params = useSearchParams();
	const deposits = useDeposits();
	const accounts = useBankAccounts();
	const bankTypes = useBankTypes();
	const offices = useOffices();
	const lines = useDepositLines();
	const cheques = usePaymentCheques();
	const types = usePaymentTypes();
	const payments = usePayments();
	const clients = useClients();
	const users = useUsers();
	const audit = useAuditEntries();

	const [query, setQuery] = useState("");
	const [range, setRange] = useState<DateRange | null>(null);
	const [account, setAccount] = useState(ALL);
	const [office, setOffice] = useState(ALL);
	const [sort, setSort] = useState<SortDescriptor>({
		column: "deposit",
		direction: "descending",
	});
	const [viewing, setViewing] = useState<DepositRow | null>(null);
	const [voiding, setVoiding] = useState<PaymentCheques | null>(null);
	const [history, setHistory] = useState<DepositRow | null>(null);
	const depositDialog = useDialogParam("payments-deposit", { clear: ["kind"] });

	const all = useMemo<DepositRow[]>(
		() =>
			deposits.map((d) => ({
				id: d.id,
				deposit: d,
				number: d.DepositNumber,
				date: d.Date,
				kind: d.DepositKind,
				account:
					accounts.find((a) => a.id === d.fkBankAccountID)?.AccountName ?? "",
				office: offices.find((o) => o.id === d.fkOfficeID)?.OfficeName ?? "",
				breakdown: breakdownOf(d),
			})),
		[deposits, accounts, offices],
	);
	const q = query.trim().toLowerCase();
	const rows = useMemo(() => {
		const from = range?.start.toString();
		const to = range?.end.toString();
		const filtered = all.filter(
			(r) =>
				(!from || r.date >= from) &&
				(!to || r.date <= to) &&
				(account === ALL || r.deposit.fkBankAccountID === account) &&
				(office === ALL || r.deposit.fkOfficeID === office) &&
				(!q ||
					String(r.number).includes(q) ||
					r.account.toLowerCase().includes(q)),
		);
		const dir = sort.direction === "ascending" ? 1 : -1;
		return [...filtered].sort(
			(a, b) =>
				dir *
				(sort.column === "date"
					? a.date.localeCompare(b.date)
					: a.number - b.number),
		);
	}, [all, range, account, office, q, sort]);

	const generalType = bankTypes.find((b) => b.SystemCode === "general")?.id;
	const generalAccounts = accounts.filter(
		(a) => a.fkBankTypeID === generalType && !a.ynDeleted,
	);

	const lineRows = useMemo<LineRow[]>(() => {
		if (!viewing) return [];
		const typeLabel = (id: string) =>
			types.find((t) => t.id === id)?.Description ?? "";
		const fromLines = lines
			.filter((l) => l.fkDepositID === viewing.id)
			.map<LineRow>((l) => {
				const p = payments.find((x) => x.id === l.PaymentID);
				const c = clients.find((x) => x.id === p?.fkClientID);
				return {
					id: l.id,
					source: "line",
					description: l.Client || (c ? c.Lastname : ""),
					typeLabel: typeLabel(l.fkPaymentTypeID),
					amount: l.Amount,
					isVoid: Boolean(p?.ynVoid),
				};
			});
		const fromCheques = cheques
			.filter((c) => c.fkDepositID === viewing.id)
			.map<LineRow>((c) => ({
				id: c.id,
				source: "other",
				description: c.ClientName
					? `${c.ClientName}, ${c.Descriptions}`
					: c.Descriptions,
				typeLabel: typeLabel(c.fkPaymentTypeID),
				amount: c.Amount,
				isVoid: c.ynVoid,
				cheque: c,
			}));
		return [...fromLines, ...fromCheques];
	}, [viewing, lines, cheques, types, payments, clients]);

	const columns: Column<DepositRow>[] = [
		{
			id: "deposit",
			name: "Deposit #",
			width: 112,
			isRowHeader: true,
			allowsSorting: true,
			render: (r) => (
				<Link
					data-testid="payments-deposits-link-deposit"
					onPress={() => openSnapshot(r.deposit.fkSnapshotID)}
				>
					<Mono>{r.number}</Mono>
				</Link>
			),
		},
		{
			id: "date",
			name: "Date",
			width: 136,
			allowsSorting: true,
			render: (r) => <DateCell value={r.date} />,
		},
		{
			id: "kind",
			name: "Kind",
			width: 128,
			render: (r) => (
				<Badge tone="neutral">{DepositDepositKindLabels[r.kind]}</Badge>
			),
		},
		{ id: "account", name: "Account", width: 264, render: (r) => r.account },
		{ id: "office", name: "Office", render: (r) => r.office },
		{
			id: "breakdown",
			name: "Breakdown",
			width: 240,
			align: "right",
			render: (r) => r.breakdown,
		},
	];

	if (!isAdmin)
		return (
			<PageBody data-testid="page-payments-deposits">
				<PageHeader className="pt-0" title="Deposits" />
				<NoAccess backHref="/payments" backLabel="Back to Payments" />
			</PageBody>
		);

	const filtering =
		Boolean(q) || range !== null || account !== ALL || office !== ALL;
	const newCashCheque = () => depositDialog.openWith({ kind: "cash-cheque" });

	return (
		<PageBody data-testid="page-payments-deposits" fill>
			<PageHeader
				breadcrumbs={[
					{ label: "Payments", href: "/payments" },
					{ label: "Deposits" },
				]}
				className="pt-0"
				primary={
					<Button
						data-testid="payments-deposits-btn-new-cash-cheque"
						onPress={newCashCheque}
						variant="primary"
					>
						<Plus aria-hidden="true" className="-ml-1 size-4" strokeWidth={2} />
						New Cash/Cheque Deposit
					</Button>
				}
				secondary={[
					<Button
						data-testid="payments-deposits-btn-new-card-debit"
						key="card"
						onPress={() => depositDialog.openWith({ kind: "card-debit" })}
						variant="secondary"
					>
						<Plus aria-hidden="true" className="-ml-1 size-4" strokeWidth={2} />
						New Card/Debit Deposit
					</Button>,
				]}
				title="Deposits"
			/>
			<DataTable
				aria-label="Deposits"
				columns={columns}
				data-testid="tbl-payments-deposits"
				dependencies={[sort]}
				empty={
					<EmptyState
						action={
							all.length === 0 ? (
								<Button
									data-testid="payments-deposits-empty-btn-new"
									onPress={newCashCheque}
									variant="secondary"
								>
									<Plus
										aria-hidden="true"
										className="-ml-1 size-4"
										strokeWidth={2}
									/>
									New Cash/Cheque Deposit
								</Button>
							) : undefined
						}
						data-testid="payments-deposits-empty"
						title={
							all.length === 0
								? "No deposits issued yet."
								: filtering
									? "No deposit matches the filters."
									: "No deposits."
						}
					/>
				}
				fillHeight
				getRowId={(r) => r.id}
				onRowAction={setViewing}
				onSortChange={setSort}
				rowActions={[
					{
						id: "open-pdf",
						label: "Open PDF",
						"data-testid": "payments-deposits-btn-open-pdf",
						onAction: (r) => openSnapshot(r.deposit.fkSnapshotID),
					},
					{
						id: "view-lines",
						label: "View Lines",
						"data-testid": "payments-deposits-btn-view-lines",
						onAction: setViewing,
					},
					{
						id: "history",
						label: "History",
						"data-testid": "payments-deposits-btn-history",
						onAction: setHistory,
					},
				]}
				rowDataAttrs={(r) => ({
					"data-row": "deposit",
					"data-deposit-number": String(r.number),
				})}
				rows={rows}
				search={{
					value: query,
					onChange: setQuery,
					searchLabel: "Search",
					searchPlaceholder: "Deposit # or account",
				}}
				sortDescriptor={sort}
				toolbarStart={
					<div className="[&>fieldset]:flex-nowrap [&>fieldset]:pb-2 [&>fieldset>*]:w-48! [&>fieldset>*:first-child]:w-64!">
						<FilterBar data-testid="pnl-payments-deposits-filters">
							<DateRangePicker
								data-testid="input-payments-deposits-date-range"
								label="Date Range"
								onChange={setRange}
								value={range}
							/>
							<Select
								data-testid="select-payments-deposits-account"
								label="Account"
								onChange={(k) => setAccount(String(k))}
								options={[
									{ id: ALL, label: "All accounts" },
									...generalAccounts.map((a) => ({
										id: a.id,
										label: a.AccountName,
									})),
								]}
								value={account}
							/>
							<Select
								data-testid="select-payments-deposits-office"
								label="Office"
								onChange={(k) => setOffice(String(k))}
								options={[
									{ id: ALL, label: "All offices" },
									...offices
										.filter((o) => !o.ynDeleted)
										.map((o) => ({ id: o.id, label: o.OfficeName })),
								]}
								value={office}
							/>
						</FilterBar>
					</div>
				}
			/>
			<PaymentsDepositDialog kind={params?.get("kind") ?? undefined} />
			<Dialog
				data-testid="dlg-payments-deposit-lines"
				isOpen={viewing !== null}
				onOpenChange={(open) => !open && setViewing(null)}
				size="lg"
				slug="payments-deposit-lines"
				title={`Deposit Lines: Deposit ${viewing?.number ?? ""}`}
			>
				<DialogBody slug="payments-deposit-lines">
					<DataTable
						aria-label="Deposit lines"
						columns={[
							{
								id: "description",
								name: "Client / Description",
								isRowHeader: true,
								wrap: true,
								render: (l: LineRow) => l.description,
							},
							{
								id: "type",
								name: "Payment Type",
								width: 160,
								render: (l) => l.typeLabel,
							},
							{
								id: "amount",
								name: "Amount",
								width: 120,
								align: "right",
								render: (l) => <MoneyCell value={l.amount} />,
							},
							{
								id: "status",
								name: "Status",
								width: 96,
								render: (l) =>
									l.isVoid ? <Badge tone="closed">Void</Badge> : null,
							},
						]}
						data-testid="tbl-payments-deposit-lines"
						getRowId={(l) => l.id}
						rowActions={[
							{
								id: "void-line",
								label: "Void Line",
								danger: true,
								"data-testid": "payments-deposits-btn-void-line",
								isHidden: (l) =>
									l.source !== "other" ||
									Boolean(l.cheque?.fkClientTrustTransferID),
								isDisabled: (l) => l.isVoid,
								disabledReason: () => "This line is already void.",
								onAction: (l) => setVoiding(l.cheque ?? null),
							},
						]}
						rowDataAttrs={(l) => ({
							"data-row": "deposit-line",
							"data-line-id": l.id,
						})}
						rows={lineRows}
					/>
				</DialogBody>
				<DialogFooter>
					<Button
						data-testid="payments-deposit-lines-btn-close"
						onPress={() => setViewing(null)}
						variant="secondary"
					>
						Close
					</Button>
				</DialogFooter>
			</Dialog>
			<ReasonDialog
				confirmLabel="Void Line"
				isOpen={voiding !== null}
				onConfirm={(reason) => {
					if (!voiding) return false;
					updatePaymentCheques(voiding.id, {
						ynVoid: true,
						VoidReason: reason,
						VoidDate: localDate(),
					});
					logAudit({
						entity: "Deposit",
						recordId: voiding.fkDepositID,
						action: "Voided",
						field: "PaymentCheques",
						newValue: voiding.Descriptions,
						reason,
						userId,
					});
					toast.success("Line voided");
					setVoiding(null);
					return undefined;
				}}
				onOpenChange={(open) => !open && setVoiding(null)}
				slug="payments-deposits-void-line"
				title={`Void Line: ${voiding?.Descriptions ?? ""}`}
				tone="danger"
			/>
			<HistoryDialog
				isOpen={history !== null}
				onOpenChange={(open) => !open && setHistory(null)}
				rows={
					history
						? historyRows(audit, {
								entity: "Deposit",
								recordIds: [history.id],
								userName: (id) =>
									users.find((u) => u.id === id)?.FullName ?? "",
							})
						: []
				}
				slug="payments-deposits-history"
				title={`Deposit History: Deposit ${history?.number ?? ""}`}
			/>
		</PageBody>
	);
}
