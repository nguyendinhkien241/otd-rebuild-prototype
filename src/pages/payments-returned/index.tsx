"use client";

import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { useBankAccounts } from "@/entities/bank-account";
import { useClientTrustTransactions } from "@/entities/client-trust-transaction";
import { useClientTrustTransactionStatuses } from "@/entities/client-trust-transaction-status";
import { useClientTrustTransactionTickets } from "@/entities/client-trust-transaction-tickets";
import { useClientTrustTransferItems } from "@/entities/client-trust-transfer-items";
import { useCosts } from "@/entities/cost";
import { useDeposits } from "@/entities/deposit";
import { useDepositLines } from "@/entities/deposit-line";
import { useDepositTrusts } from "@/entities/deposit-trust";
import { useDepositTrustLines } from "@/entities/deposit-trust-line";
import { usePayments } from "@/entities/payment";
import { usePaymentBillables } from "@/entities/payment-billable";
import { usePaymentCosts } from "@/entities/payment-cost";
import { usePaymentTypes } from "@/entities/payment-type";
import { useProgramSettings } from "@/entities/program-settings";
import { useTickets } from "@/entities/ticket";
import { useTicketBillables } from "@/entities/ticket-billable";
import { localDate } from "@/shared/lib/format";
import { MESSAGE_PARTS, msg } from "@/shared/lib/messages";
import { useSession } from "@/shared/lib/session";
import { receiptState } from "@/shared/lib/trust-balance";
import {
	Badge,
	Banner,
	Button,
	type Column,
	ConfirmDialog,
	DataTable,
	DatePicker,
	type DateValue,
	DateCell,
	DateRangePicker,
	type DateRangePickerProps,
	EmptyState,
	ErrorSummary,
	type FieldErrorRef,
	FieldSpan,
	FilterBar,
	FormSection,
	Link,
	MoneyCell,
	Mono,
	NoAccess,
	PageBody,
	PageHeader,
	type Selection,
	Select,
	TextField,
	toast,
} from "@/shared/ui";
import {
	processReturned,
	type ReturnedOutcome,
	type ReturnedRow,
} from "./process-returned";

type DateRange = NonNullable<DateRangePickerProps["value"]>;
const ALL = "all";

/** Record cheques, credit and debit payments that the bank sent back (SCR-PAY-03, REQ-PAY-06, REQ-TRU-10). ROLE-ADMIN. */
export default function PaymentsReturnedPage() {
	const router = useRouter();
	const session = useSession();
	const userId = session?.id ?? "";
	const isAdmin = session?.role === "ROLE-ADMIN";
	const deposits = useDeposits();
	const depositLines = useDepositLines();
	const trustDeposits = useDepositTrusts();
	const trustLines = useDepositTrustLines();
	const payments = usePayments();
	const types = usePaymentTypes();
	const accounts = useBankAccounts();
	const entries = useClientTrustTransactions();
	const entryTickets = useClientTrustTransactionTickets();
	const statuses = useClientTrustTransactionStatuses();
	const transferItems = useClientTrustTransferItems();
	const pBillables = usePaymentBillables();
	const pCosts = usePaymentCosts();
	const fees = useTicketBillables();
	const costs = useCosts();
	const tickets = useTickets();
	const [settings] = useProgramSettings();

	const [account, setAccount] = useState(ALL);
	const [range, setRange] = useState<DateRange | null>(null);
	const [selection, setSelection] = useState<Selection>(new Set());
	const [dateReturned, setDateReturned] = useState<DateValue | null>(null);
	const [reason, setReason] = useState("");
	const [errors, setErrors] = useState<FieldErrorRef[]>([]);
	const [notice, setNotice] = useState<string | null>(null);
	const [confirm, setConfirm] = useState<string | null>(null);
	const [outcomes, setOutcomes] = useState<ReturnedOutcome[] | null>(null);
	const invalid = (field: string) => errors.some((e) => e.field === field);

	const all = useMemo<ReturnedRow[]>(() => {
		const typeLabel = (id: string) =>
			types.find((t) => t.id === id)?.Description ?? "";
		const potsOf = (ids: string[]) =>
			ids.map((id) => tickets.find((t) => t.id === id)?.POT ?? "").join(", ");
		const general = depositLines.map<ReturnedRow | null>((l) => {
			const dep = deposits.find((d) => d.id === l.fkDepositID);
			const p = payments.find((x) => x.id === l.PaymentID);
			if (!dep || !p) return null;
			return {
				id: `g-${l.id}`,
				source: "General",
				accountId: dep.fkBankAccountID,
				depositDate: dep.Date,
				depositNumber: dep.DepositNumber,
				client: l.Client,
				pot: potsOf([p.fkTicketID]),
				typeLabel: typeLabel(l.fkPaymentTypeID),
				amount: l.Amount,
				returned: p.ynNSF,
				payment: p,
			};
		});
		const trust = trustLines.map<ReturnedRow | null>((l) => {
			const dep = trustDeposits.find((d) => d.id === l.fkDepositTrustID);
			const entry = entries.find((e) => e.id === l.fkClientTrustTransactionID);
			if (!dep || !entry) return null;
			return {
				id: `t-${l.id}`,
				source: "Trust",
				accountId: dep.fkBankAccountID,
				depositDate: dep.Date,
				depositNumber: dep.DepositNumber,
				client: l.Client,
				pot: potsOf(
					entryTickets
						.filter((k) => k.fkClientTrustTransactionID === entry.id)
						.map((k) => k.fkTicketID),
				),
				typeLabel: typeLabel(l.fkPaymentTypeID),
				amount: l.Amount,
				returned: receiptState(entry, entries, statuses) === "Bounced",
				entry,
			};
		});
		return [...general, ...trust]
			.filter((r): r is ReturnedRow => r !== null)
			.sort(
				(a, b) =>
					b.depositDate.localeCompare(a.depositDate) ||
					b.depositNumber - a.depositNumber,
			);
	}, [
		depositLines,
		trustLines,
		deposits,
		trustDeposits,
		payments,
		entries,
		entryTickets,
		statuses,
		types,
		tickets,
	]);

	const accountOptions = useMemo(() => {
		const ids = new Set(all.map((r) => r.accountId));
		return accounts
			.filter((a) => ids.has(a.id))
			.map((a) => ({ id: a.id, label: a.AccountName }));
	}, [all, accounts]);

	const rows = useMemo(() => {
		const from = range?.start.toString();
		const to = range?.end.toString();
		return all.filter(
			(r) =>
				(!from || r.depositDate >= from) &&
				(!to || r.depositDate <= to) &&
				(account === ALL || r.accountId === account),
		);
	}, [all, range, account]);

	const selectedRows = (): ReturnedRow[] =>
		selection === "all"
			? rows
			: rows.filter((r) => (selection as Set<unknown>).has(r.id));

	const columns: Column<ReturnedRow>[] = [
		{
			id: "deposit-date",
			name: "Deposit Date",
			width: 128,
			render: (r) => <DateCell value={r.depositDate} />,
		},
		{
			id: "deposit",
			name: "Deposit #",
			width: 104,
			render: (r) => <Mono>{r.depositNumber}</Mono>,
		},
		{
			id: "client",
			name: "Client",
			isRowHeader: true,
			render: (r) => r.client,
		},
		{
			id: "offence",
			name: "Offence #",
			width: 120,
			render: (r) => <Mono>{r.pot}</Mono>,
		},
		{ id: "type", name: "Payment Type", render: (r) => r.typeLabel },
		{
			id: "amount",
			name: "Amount",
			width: 112,
			align: "right",
			render: (r) => <MoneyCell value={r.amount} />,
		},
		{
			id: "source",
			name: "Source",
			width: 96,
			render: (r) => (
				<Badge tone={r.source === "Trust" ? "warning" : "neutral"}>
					{r.source}
				</Badge>
			),
		},
		{
			id: "status",
			name: "Status",
			width: 104,
			render: (r) =>
				r.returned ? <Badge tone="danger">Returned</Badge> : null,
		},
	];

	if (!isAdmin)
		return (
			<PageBody data-testid="page-payments-returned">
				<PageHeader className="pt-0" title="Returned Cheques/Credit/Debit" />
				<NoAccess backHref="/payments" backLabel="Back to Payments" />
			</PageBody>
		);

	/** MSG_TRU_W01 for a trust receipt whose funds were already transferred (tickets now holding them). */
	const transferWarning = (selected: ReturnedRow[]): string => {
		const pots = new Set<string>();
		for (const r of selected) {
			if (!r.entry) continue;
			for (const it of transferItems.filter(
				(x) => x.fkClientTrustTransactionID === r.entry?.id,
			)) {
				const ticketId =
					fees.find((f) => f.id === it.fkBillableID)?.fkTicketID ??
					costs.find((c) => c.id === it.fkCostID)?.fkTicketID;
				const pot = tickets.find((t) => t.id === ticketId)?.POT;
				if (pot) pots.add(pot);
			}
		}
		if (pots.size === 0) return "";
		const w = MESSAGE_PARTS.MSG_TRU_W01 ?? [];
		return `${w[0] ?? ""} ${[...pots].join(", ")}`;
	};

	const process = () => {
		const selected = selectedRows();
		setNotice(null);
		if (selected.length === 0) {
			setNotice(msg("MSG_PAY_E18"));
			setErrors([]);
			return;
		}
		const missing: FieldErrorRef[] = [];
		if (!dateReturned)
			missing.push({
				field: "input-payments-returned-date-returned",
				label: "Date Returned by Bank",
			});
		else if (dateReturned.toString() > localDate())
			missing.push({
				field: "input-payments-returned-date-returned",
				label: "Date Returned by Bank",
			});
		if (reason.trim() === "")
			missing.push({
				field: "input-payments-returned-reason",
				label: "Reason",
			});
		setErrors(missing);
		if (missing.length) return;
		const warn = transferWarning(selected);
		setConfirm(warn ? `${msg("MSG_PAY_C03")} ${warn}` : msg("MSG_PAY_C03"));
	};

	const run = () => {
		const selected = selectedRows();
		const result = processReturned({
			rows: selected,
			reason: reason.trim(),
			dateReturned: dateReturned?.toString() ?? localDate(),
			userId,
			payments,
			paymentBillables: pBillables,
			paymentCosts: pCosts,
			fees,
			costs,
			types,
			entries,
			entryTickets,
			statuses,
			daysChequeClears: settings?.DaysChequeClears ?? 0,
		});
		setOutcomes(result);
		setSelection(new Set());
		const ok = result.filter((r) => r.ok).length;
		toast.success(`${ok} item(s) recorded as returned`);
		setConfirm(null);
	};

	return (
		<PageBody data-testid="page-payments-returned">
			<PageHeader
				breadcrumbs={[
					{ label: "Payments", href: "/payments" },
					{ label: "Returned" },
				]}
				className="pt-0"
				primary={
					<Button
						data-testid="payments-returned-btn-process"
						onPress={process}
						variant="primary"
					>
						Process selected item as returned
					</Button>
				}
				secondary={[
					<Button
						data-testid="payments-returned-btn-close"
						key="close"
						onPress={() => router.push("/payments")}
						variant="secondary"
					>
						Close
					</Button>,
				]}
				title="Returned Cheques/Credit/Debit"
			/>
			{notice ? (
				<div className="mb-4">
					<Banner
						data-testid="banner-payments-returned-notice"
						role="alert"
						tone="danger"
					>
						{notice}
					</Banner>
				</div>
			) : null}
			{errors.length ? (
				<div className="mb-4">
					<ErrorSummary errors={errors} scope="payments-returned" />
				</div>
			) : null}
			<div className="mb-6">
				<FormSection>
					<FieldSpan span={2}>
						<DatePicker
							data-testid="input-payments-returned-date-returned"
							isInvalid={invalid("input-payments-returned-date-returned")}
							isRequired
							label="Date Returned by Bank"
							onChange={(v) => {
								setDateReturned(v);
								setErrors((e) =>
									e.filter(
										(x) => x.field !== "input-payments-returned-date-returned",
									),
								);
							}}
							value={dateReturned}
						/>
					</FieldSpan>
					<FieldSpan span={4}>
						<TextField
							data-testid="input-payments-returned-reason"
							isInvalid={invalid("input-payments-returned-reason")}
							isRequired
							label="Reason"
							onChange={(v) => {
								setReason(v);
								setErrors((e) =>
									e.filter((x) => x.field !== "input-payments-returned-reason"),
								);
							}}
							value={reason}
						/>
					</FieldSpan>
				</FormSection>
			</div>
			<FilterBar data-testid="pnl-payments-returned-filters">
				<Select
					data-testid="select-payments-returned-account"
					label="Account"
					onChange={(k) => setAccount(String(k))}
					options={[{ id: ALL, label: "All accounts" }, ...accountOptions]}
					value={account}
				/>
				<DateRangePicker
					data-testid="input-payments-returned-date-range"
					label="Date Range"
					onChange={setRange}
					value={range}
				/>
			</FilterBar>
			<DataTable
				aria-label="Deposit lines"
				columns={columns}
				data-testid="tbl-payments-returned-lines"
				empty={
					<EmptyState
						data-testid="payments-returned-empty"
						title="No deposit lines match."
					/>
				}
				getRowId={(r) => r.id}
				onSelectionChange={(s) => {
					setSelection(s);
					setNotice(null);
				}}
				rowDataAttrs={(r) => ({
					"data-row": "deposit-line",
					"data-line-id": r.id,
				})}
				rows={rows}
				selectedKeys={selection}
				selectionMode="multiple"
			/>
			{outcomes ? (
				<div className="mt-8">
					<h2 className="text-heading text-fg mb-3 font-semibold">Result</h2>
					<DataTable
						aria-label="Result"
						columns={[
							{
								id: "item",
								name: "Item",
								isRowHeader: true,
								render: (o: ReturnedOutcome) => o.label,
							},
							{
								id: "source",
								name: "Source",
								width: 112,
								render: (o) => o.source,
							},
							{
								id: "outcome",
								name: "Outcome",
								wrap: true,
								render: (o) => (
									<span className={o.ok ? "text-open" : "text-danger"}>
										{o.text}
									</span>
								),
							},
						]}
						data-testid="tbl-payments-returned-result"
						getRowId={(o) => o.id}
						rowDataAttrs={(o) => ({
							"data-row": "returned-result",
							"data-line-id": o.id,
						})}
						rows={outcomes}
					/>
					{outcomes.some((o) => o.ok && o.source === "Trust") ? (
						<p className="text-body mt-3">
							<Link
								data-testid="payments-returned-link-trust"
								href="/trust-accounting"
							>
								Open Trust Accounting
							</Link>
						</p>
					) : null}
				</div>
			) : null}
			<ConfirmDialog
				confirmLabel="Record as returned"
				data-testid="dlg-payments-returned-confirm"
				isOpen={confirm !== null}
				message={confirm ?? ""}
				onConfirm={run}
				onOpenChange={(open) => !open && setConfirm(null)}
				title="Record as returned?"
				tone="danger"
			/>
		</PageBody>
	);
}
