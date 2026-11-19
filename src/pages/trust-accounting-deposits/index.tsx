"use client";

import { Plus } from "lucide-react";
import { useMemo, useState } from "react";
import { historyRows, useAuditEntries } from "@/entities/audit-entry";
import { useBankAccounts } from "@/entities/bank-account";
import {
	type DepositTrust,
	DepositTrustDepositKindLabels,
	useDepositTrusts,
} from "@/entities/deposit-trust";
import { useOffices } from "@/entities/office";
import { openSnapshot } from "@/entities/snap-shot";
import { useUsers } from "@/entities/user";
import { TrustAccountingDepositDialog } from "@/features/trust-accounting-deposit";
import { formatMoney } from "@/shared/lib/format";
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
	EmptyState,
	HistoryDialog,
	Link,
	Mono,
	NoAccess,
	PageBody,
	PageHeader,
	type SortDescriptor,
} from "@/shared/ui";

type DateRange = NonNullable<DateRangePickerProps["value"]>;

interface Row {
	id: string;
	deposit: DepositTrust;
	account: string;
	office: string;
	breakdown: string;
}

function breakdownOf(d: DepositTrust): string {
	return [
		["Cash", d.CashAmount],
		["Cheque", d.ChequeAmount],
		["Visa", d.VisaAmount],
		["M/C", d.McAmount],
		["Amex", d.AmexAmount],
		["Debit", d.DebitAmount],
		["E-transfer", d.OtherAmount],
	]
		.filter(([, v]) => Number(v) > 0)
		.map(([label, v]) => `${label} ${formatMoney(Number(v))}`)
		.join(" · ");
}

/** Trust deposit slips issued (SCR-TRU-10): find a slip, see whether it is reconciled, reopen its PDF; ROLE-ADMIN only. */
export default function TrustAccountingDepositsPage() {
	const role = useSession()?.role;
	const deposits = useDepositTrusts();
	const accounts = useBankAccounts();
	const offices = useOffices();
	const users = useUsers();
	const audit = useAuditEntries();
	const dialog = useDialogParam("trust-accounting-deposit", { clear: [] });
	const [query, setQuery] = useState("");
	const [range, setRange] = useState<DateRange | null>(null);
	const [sort, setSort] = useState<SortDescriptor>({
		column: "date",
		direction: "descending",
	});
	const [history, setHistory] = useState<Row | undefined>();

	const all = useMemo<Row[]>(
		() =>
			deposits.map((d) => ({
				id: d.id,
				deposit: d,
				account:
					accounts.find((a) => a.id === d.fkBankAccountID)?.AccountName ?? "",
				office: offices.find((o) => o.id === d.fkOfficeID)?.OfficeName ?? "",
				breakdown: breakdownOf(d),
			})),
		[deposits, accounts, offices],
	);
	const q = query.trim().toLowerCase();
	const rows = useMemo(() => {
		const filtered = all.filter((r) => {
			const day = r.deposit.Date.slice(0, 10);
			return (
				(!range ||
					(day >= range.start.toString() && day <= range.end.toString())) &&
				(!q ||
					String(r.deposit.DepositNumber).includes(q) ||
					r.account.toLowerCase().includes(q))
			);
		});
		const d = sort.direction === "ascending" ? 1 : -1;
		return [...filtered].sort((a, b) =>
			sort.column === "deposit"
				? d * (a.deposit.DepositNumber - b.deposit.DepositNumber)
				: d * a.deposit.Date.localeCompare(b.deposit.Date),
		);
	}, [all, range, q, sort]);

	const historyData = useMemo(
		() =>
			history
				? historyRows(audit, {
						entity: "DepositTrust",
						recordIds: [history.id],
						userName: (id) => users.find((u) => u.id === id)?.FullName ?? "",
					})
				: [],
		[history, audit, users],
	);

	if (role !== "ROLE-ADMIN")
		return (
			<PageBody data-testid="page-trust-accounting-deposits">
				<PageHeader className="pt-0" title="Trust Deposits" />
				<NoAccess backHref="/" backLabel="Back to Today" />
			</PageBody>
		);

	const columns: Column<Row>[] = [
		{
			id: "deposit",
			name: "Deposit #",
			width: 112,
			isRowHeader: true,
			allowsSorting: true,
			render: (r) => (
				<Link
					data-testid="trust-accounting-deposits-link-deposit"
					onPress={() => openSnapshot(r.deposit.fkSnapshotID)}
				>
					<Mono>{r.deposit.DepositNumber}</Mono>
				</Link>
			),
		},
		{
			id: "date",
			name: "Date",
			width: 128,
			allowsSorting: true,
			render: (r) => <DateCell value={r.deposit.Date} />,
		},
		{
			id: "type",
			name: "Type",
			width: 128,
			render: (r) => (
				<Badge tone="neutral">
					{DepositTrustDepositKindLabels[r.deposit.DepositKind]}
				</Badge>
			),
		},
		{ id: "account", name: "Account", wrap: true, render: (r) => r.account },
		{ id: "office", name: "Office", wrap: true, render: (r) => r.office },
		{
			id: "breakdown",
			name: "Breakdown",
			width: 250,
			align: "right",
			wrap: true,
			render: (r) => r.breakdown,
		},
		{
			id: "reconciled",
			name: "Reconciled",
			width: 128,
			render: (r) => <DateCell value={r.deposit.ReconciledDate} />,
		},
	];

	return (
		<PageBody data-testid="page-trust-accounting-deposits" fill>
			<PageHeader
				breadcrumbs={[
					{ label: "Trust Accounting", href: "/trust-accounting" },
					{ label: "Trust Deposits" },
				]}
				className="pt-0"
				primary={
					<Button
						data-testid="trust-accounting-deposits-btn-trust-deposit"
						onPress={dialog.open}
						variant="primary"
					>
						<Plus aria-hidden="true" className="-ml-1 size-4" strokeWidth={2} />
						Trust Deposit
					</Button>
				}
				title="Trust Deposits"
			/>
			<DataTable
				aria-label="Trust Deposits"
				columns={columns}
				data-testid="tbl-trust-accounting-deposits"
				dependencies={[sort]}
				empty={
					<EmptyState
						action={
							query.trim() || range ? undefined : (
								<Button
									data-testid="trust-accounting-deposits-empty-btn-trust-deposit"
									onPress={dialog.open}
									variant="secondary"
								>
									<Plus
										aria-hidden="true"
										className="-ml-1 size-4"
										strokeWidth={2}
									/>
									Trust Deposit
								</Button>
							)
						}
						data-testid="trust-accounting-deposits-empty"
						title={
							query.trim()
								? `No deposit matches "${query.trim()}".`
								: range
									? "No deposit in this date range."
									: "No trust deposits issued yet."
						}
					/>
				}
				fillHeight
				getRowId={(r) => r.id}
				onRowAction={(r) => openSnapshot(r.deposit.fkSnapshotID)}
				onSortChange={setSort}
				rowActions={[
					{
						id: "open-slip",
						label: "Open Slip PDF",
						onAction: (r) => openSnapshot(r.deposit.fkSnapshotID),
						"data-testid": "trust-accounting-deposits-btn-open-slip",
					},
					{
						id: "history",
						label: "History",
						onAction: (r) => setHistory(r),
						"data-testid": "trust-accounting-deposits-btn-history",
					},
				]}
				rowDataAttrs={(r) => ({
					"data-row": "trust-deposit",
					"data-deposit-number": String(r.deposit.DepositNumber),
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
					<div className="flex min-h-15 w-64 items-end">
						<DateRangePicker
							data-testid="input-trust-accounting-deposits-date-range"
							label="Date Range"
							onChange={setRange}
							value={range}
						/>
					</div>
				}
			/>
			<TrustAccountingDepositDialog onDone={dialog.close} />
			<HistoryDialog
				isOpen={Boolean(history)}
				onOpenChange={(open) => {
					if (!open) setHistory(undefined);
				}}
				rows={historyData}
				slug="trust-accounting-deposits-history"
				title={`Deposit History: Deposit ${history?.deposit.DepositNumber ?? ""}`}
			/>
		</PageBody>
	);
}
