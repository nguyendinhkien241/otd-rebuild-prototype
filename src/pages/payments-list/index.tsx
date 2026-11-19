"use client";

import { Banknote, Inbox, Plus, Undo2 } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { useMemo, useState } from "react";
import { historyRows, useAuditEntries } from "@/entities/audit-entry";
import { useBillableItems } from "@/entities/billable-item";
import { useCosts } from "@/entities/cost";
import { useDeposits } from "@/entities/deposit";
import {
	type PaymentRecordType,
	PaymentRecordTypeLabels,
	usePayments,
} from "@/entities/payment";
import { usePaymentBillables } from "@/entities/payment-billable";
import { usePaymentCosts } from "@/entities/payment-cost";
import { openSnapshot } from "@/entities/snap-shot";
import { useTicketBillables } from "@/entities/ticket-billable";
import { useUsers } from "@/entities/user";
import { PaymentsPaymentDialog } from "@/features/payments-payment";
import { PaymentsRefundDialog } from "@/features/payments-refund";
import { formatMoney, localDate } from "@/shared/lib/format";
import { MESSAGE_PARTS, type MessageCode, msg } from "@/shared/lib/messages";
import { useSession } from "@/shared/lib/session";
import { useDialogParam } from "@/shared/lib/use-dialog-param";
import {
	Badge,
	type BadgeTone,
	Banner,
	Button,
	type Column,
	DataTable,
	DateCell,
	EmptyState,
	HistoryDialog,
	Link,
	MoneyCell,
	Mono,
	PageBody,
	PageHeader,
	type PageHeaderMoreItem,
	ReasonDialog,
	Select,
	type SortDescriptor,
	StatStrip,
	StatTile,
	StatusTabs,
	toast,
} from "@/shared/ui";
import {
	type PaymentRow,
	type PaymentStatus,
	usePaymentRows,
} from "@/widgets/payments-core";
import { voidPayment } from "./void-payment";

type StatusFilter = "all" | "undeposited" | "deposited" | "voided" | "returned";
type TypeFilter = "all" | PaymentRecordType;

const STATUS_TONE: Record<PaymentStatus, BadgeTone> = {
	Undeposited: "warning",
	Deposited: "open",
	Voided: "closed",
	Returned: "danger",
};
const TYPE_TONE: Record<PaymentRecordType, BadgeTone> = {
	"general-receipt": "open",
	refund: "neutral",
	"bad-debt": "warning",
	"nsf-reversal": "danger",
	"trust-fee": "neutral",
};
const TYPE_OPTIONS = [
	{ id: "all", label: "All types" },
	{ id: "general-receipt", label: PaymentRecordTypeLabels["general-receipt"] },
	{ id: "refund", label: PaymentRecordTypeLabels.refund },
	{ id: "bad-debt", label: PaymentRecordTypeLabels["bad-debt"] },
	{ id: "nsf-reversal", label: PaymentRecordTypeLabels["nsf-reversal"] },
	{ id: "trust-fee", label: PaymentRecordTypeLabels["trust-fee"] },
];

function documentLabel(type: PaymentRecordType): string {
	if (type === "refund") return "Open Refund Slip";
	if (type === "nsf-reversal") return "Open Bounced Receipt";
	return "Open Receipt";
}

/** Why Edit is not possible (BR-PAY-06): the message of the rule, or nothing when it is. */
function editBlock(r: PaymentRow): string | undefined {
	const p = r.payment;
	if (p.RecordType === "trust-fee") return msg("MSG_PAY_E13");
	if (p.RecordType !== "general-receipt" || p.ynVoid || p.ynNSF)
		return msg("MSG_PAY_E17");
	if (p.fkDepositID) return msg("MSG_GLOBAL_E06");
	return undefined;
}

/** Why Void is not possible (BR-PAY-07). */
function voidBlock(r: PaymentRow): string | undefined {
	const p = r.payment;
	if (p.RecordType === "trust-fee") return msg("MSG_PAY_E13");
	if (p.RecordType !== "general-receipt" || p.ynVoid || p.ynNSF)
		return msg("MSG_PAY_E17");
	return undefined;
}

function compare(a: PaymentRow, b: PaymentRow, column: string): number {
	if (column === "client") return a.client.localeCompare(b.client);
	return (
		a.date.localeCompare(b.date) ||
		a.dateTimeStamp.localeCompare(b.dateTimeStamp)
	);
}

/** Payments: every receipt, refund, Bad Debt, NSF and trust fee payment (SCR-PAY-06). Whole row opens the document. */
export default function PaymentsListPage() {
	const router = useRouter();
	const params = useSearchParams();
	const session = useSession();
	const userId = session?.id ?? "";
	const isAdmin = session?.role === "ROLE-ADMIN";
	const users = useUsers();
	const all = usePaymentRows();
	const payments = usePayments();
	const paymentBillables = usePaymentBillables();
	const paymentCosts = usePaymentCosts();
	const fees = useTicketBillables();
	const costs = useCosts();
	const items = useBillableItems();
	const audit = useAuditEntries();

	const [status, setStatus] = useState<StatusFilter>("all");
	const [type, setType] = useState<TypeFilter>("all");
	const [query, setQuery] = useState("");
	const [sort, setSort] = useState<SortDescriptor>({
		column: "date",
		direction: "descending",
	});
	const [voiding, setVoiding] = useState<PaymentRow | null>(null);
	const [voidNotice, setVoidNotice] = useState<string | null>(null);
	const [history, setHistory] = useState<PaymentRow | null>(null);

	const paymentDialog = useDialogParam("payments-payment", {
		clear: ["ticket", "payment", "returnTo"],
	});
	const refundDialog = useDialogParam("payments-refund", {
		clear: ["ticket", "returnTo"],
	});

	const counts = useMemo(
		() => ({
			all: all.length,
			undeposited: all.filter((r) => r.status === "Undeposited").length,
			deposited: all.filter((r) => r.status === "Deposited").length,
			voided: all.filter((r) => r.status === "Voided").length,
			returned: all.filter((r) => r.status === "Returned").length,
		}),
		[all],
	);
	const q = query.trim().toLowerCase();
	const rows = useMemo(() => {
		const filtered = all.filter(
			(r) =>
				(status === "all" || r.status?.toLowerCase() === status) &&
				(type === "all" || r.type === type) &&
				(!q ||
					String(r.receiptNumber ?? "").includes(q) ||
					r.pot.toLowerCase().includes(q) ||
					r.client.toLowerCase().includes(q)),
		);
		const dir = sort.direction === "ascending" ? 1 : -1;
		return [...filtered].sort(
			(a, b) => dir * compare(a, b, String(sort.column)),
		);
	}, [all, status, type, q, sort]);

	const openDocument = (r: PaymentRow) => openSnapshot(r.payment.fkSnapshotID);
	const openRow = (r: PaymentRow) => {
		if (r.payment.fkSnapshotID) openDocument(r);
		else router.push(`/billing/${r.ticketId}`);
	};

	const columns: Column<PaymentRow>[] = [
		{
			id: "receipt",
			name: "Receipt #",
			width: 96,
			isRowHeader: true,
			render: (r) =>
				r.receiptNumber !== undefined ? (
					<Link
						data-testid="payments-list-link-receipt"
						onPress={() => openDocument(r)}
					>
						<Mono>{r.receiptNumber}</Mono>
					</Link>
				) : null,
		},
		{
			id: "date",
			name: "Date",
			width: 120,
			allowsSorting: true,
			render: (r) => <DateCell value={r.date} />,
		},
		{
			id: "client",
			name: "Client",
			allowsSorting: true,
			render: (r) => (
				<Link
					className="block truncate"
					data-testid="payments-list-link-client"
					href={`/clients/${r.clientId}`}
				>
					{r.client}
				</Link>
			),
		},
		{
			id: "offence",
			name: "Offence #",
			width: 120,
			render: (r) => (
				<Link
					data-testid="payments-list-link-offence"
					href={`/billing/${r.ticketId}`}
				>
					<Mono>{r.pot}</Mono>
				</Link>
			),
		},
		{
			id: "type",
			name: "Type",
			width: 120,
			render: (r) => (
				<Badge tone={TYPE_TONE[r.type]}>
					{PaymentRecordTypeLabels[r.type]}
				</Badge>
			),
		},
		{
			id: "amount",
			name: "Amount",
			width: 112,
			align: "right",
			render: (r) => <MoneyCell value={r.amount} />,
		},
		{
			id: "status",
			name: "Status",
			width: 120,
			render: (r) =>
				r.status ? (
					<Badge tone={STATUS_TONE[r.status]}>{r.status}</Badge>
				) : null,
		},
		{
			id: "ticket-owing",
			name: "Ticket Owing",
			width: 136,
			align: "right",
			render: (r) => <MoneyCell owing value={r.ticketOwing} />,
		},
	];

	const more: PageHeaderMoreItem[] = isAdmin
		? [
				{
					id: "returned",
					label: "Returned Cheques/Credit/Debit",
					"data-testid": "payments-list-btn-returned",
					href: "/payments/returned",
				},
				{
					id: "deposit-history",
					label: "Deposit History",
					"data-testid": "payments-list-btn-deposit-history",
					href: "/payments/deposits",
				},
				{
					id: "financial-reports",
					label: "Financial Reports",
					"data-testid": "payments-list-btn-financial-reports",
					href: "/payments/reports",
				},
			]
		: [];

	const lineLabel = (id: string) => {
		const fee = fees.find((f) => f.id === id);
		if (fee)
			return (
				items.find((i) => i.id === fee.fkBillableItemID)?.Description ?? id
			);
		return costs.find((c) => c.id === id)?.Description ?? id;
	};

	const confirmVoid = (reason: string) => {
		if (!voiding) return false;
		const blocking = voidPayment({
			payment: voiding.payment,
			reason,
			userId,
			today: localDate(),
			payments,
			paymentBillables,
			paymentCosts,
			fees,
			costs,
			lineLabel,
		});
		if (blocking) {
			const parts = MESSAGE_PARTS.MSG_PAY_E04 ?? [];
			setVoidNotice(
				`${parts[0] ?? msg("MSG_PAY_E04" as MessageCode)} ${blocking.join(", ")}`,
			);
			return false;
		}
		toast.success("Payment voided");
		setVoiding(null);
		setVoidNotice(null);
		return undefined;
	};

	const emptyAction = (
		<Button
			data-testid="payments-list-empty-btn-record"
			onPress={() => paymentDialog.open()}
			variant="secondary"
		>
			<Plus aria-hidden="true" className="-ml-1 size-4" strokeWidth={2} />
			Record Payment
		</Button>
	);
	const emptyTitle = q
		? `No payment matches "${query.trim()}".`
		: all.length === 0
			? "No payments recorded yet."
			: "No payment matches the filters.";

	const returnTo = params?.get("returnTo") ?? undefined;

	return (
		<PageBody data-testid="page-payments-list" fill>
			<PageHeader
				className="pt-0"
				more={more}
				moreTestId="payments-list-btn-header-more"
				primary={
					<Button
						data-testid="payments-list-btn-record-payment"
						onPress={() => paymentDialog.open()}
						variant="primary"
					>
						<Plus aria-hidden="true" className="-ml-1 size-4" strokeWidth={2} />
						Record Payment
					</Button>
				}
				secondary={
					isAdmin
						? [
								<Button
									data-testid="payments-list-btn-refund"
									key="refund"
									onPress={() => refundDialog.open()}
									variant="secondary"
								>
									Refund
								</Button>,
							]
						: undefined
				}
				title="Payments"
			>
				<PaymentsSummary isAdmin={isAdmin} rows={all} />
			</PageHeader>
			<DataTable
				aria-label="Payments"
				columns={columns}
				data-testid="tbl-payments-list"
				dependencies={[sort, isAdmin]}
				empty={
					<EmptyState
						action={all.length === 0 ? emptyAction : undefined}
						data-testid="payments-list-empty"
						title={emptyTitle}
					/>
				}
				fillHeight
				getRowId={(r) => r.id}
				onRowAction={openRow}
				onSortChange={setSort}
				rowActions={[
					{
						id: "open-receipt",
						label: (r) => documentLabel(r.type),
						"data-testid": "payments-list-btn-open-receipt",
						isDisabled: (r) => !r.payment.fkSnapshotID,
						disabledReason: () => "This record has no receipt document.",
						onAction: openDocument,
					},
					{
						id: "record-payment-row",
						label: "Record Payment",
						"data-testid": "payments-list-btn-record-payment-row",
						onAction: (r) => paymentDialog.openWith({ ticket: r.ticketId }),
					},
					{
						id: "edit",
						label: "Edit",
						"data-testid": "payments-list-btn-edit",
						isHidden: () => !isAdmin,
						isDisabled: (r) => editBlock(r) !== undefined,
						disabledReason: (r) => editBlock(r) ?? "",
						onAction: (r) => paymentDialog.openWith({ payment: r.id }),
					},
					{
						id: "refund-row",
						label: "Refund",
						"data-testid": "payments-list-btn-refund-row",
						isHidden: () => !isAdmin,
						onAction: (r) => refundDialog.openWith({ ticket: r.ticketId }),
					},
					{
						id: "history",
						label: "History",
						"data-testid": "payments-list-btn-history",
						isHidden: () => !isAdmin,
						onAction: (r) => setHistory(r),
					},
					{
						id: "void",
						label: "Void",
						danger: true,
						"data-testid": "payments-list-btn-void",
						isHidden: () => !isAdmin,
						isDisabled: (r) => voidBlock(r) !== undefined,
						disabledReason: (r) => voidBlock(r) ?? "",
						onAction: (r) => {
							setVoidNotice(null);
							setVoiding(r);
						},
					},
				]}
				rowDataAttrs={(r) => ({
					"data-row": "payment",
					"data-payment-id": r.id,
				})}
				rows={rows}
				search={{
					value: query,
					onChange: setQuery,
					searchLabel: "Search",
					searchPlaceholder: "Receipt #, offence # or client",
				}}
				sortDescriptor={sort}
				toolbarStart={
					<div className="flex items-end gap-6">
						<StatusTabs
							aria-label="Status"
							data-testid="payments-list-tabs"
							items={[
								{ id: "all", label: "All", count: counts.all },
								{
									id: "undeposited",
									label: "Undeposited",
									count: counts.undeposited,
									tone: "warning",
								},
								{
									id: "deposited",
									label: "Deposited",
									count: counts.deposited,
								},
								{ id: "voided", label: "Voided", count: counts.voided },
								{
									id: "returned",
									label: "Returned",
									count: counts.returned,
									tone: "danger",
								},
							]}
							onSelectionChange={(id) => setStatus(id as StatusFilter)}
							selectedKey={status}
						/>
						<div className="mb-2 w-60">
							<Select
								className="flex-row! items-center gap-3 [&>button]:flex-1 [&>label]:shrink-0 [&>label]:whitespace-nowrap"
								data-testid="select-payments-list-type"
								label="Type"
								onChange={(k) => setType(String(k) as TypeFilter)}
								options={TYPE_OPTIONS}
								value={type}
							/>
						</div>
					</div>
				}
			/>
			<PaymentsPaymentDialog
				paymentId={params?.get("payment") ?? undefined}
				returnTo={returnTo}
				ticketId={params?.get("ticket") ?? undefined}
			/>
			<PaymentsRefundDialog
				returnTo={returnTo}
				ticketId={params?.get("ticket") ?? undefined}
			/>
			<ReasonDialog
				confirmLabel="Void Payment"
				isOpen={voiding !== null}
				message={
					voiding
						? `${voiding.client} · ${formatMoney(voiding.amount)}`
						: undefined
				}
				notice={
					voidNotice ? (
						<Banner data-testid="banner-payments-list-void" tone="warning">
							{voidNotice}
						</Banner>
					) : undefined
				}
				onConfirm={confirmVoid}
				onOpenChange={(open) => {
					if (!open) {
						setVoiding(null);
						setVoidNotice(null);
					}
				}}
				slug="payments-list-void"
				title={`Void Receipt ${voiding?.receiptNumber ?? ""}`}
				tone="danger"
			/>
			<HistoryDialog
				isOpen={history !== null}
				onOpenChange={(open) => !open && setHistory(null)}
				rows={
					history
						? historyRows(audit, {
								entity: "Payment",
								recordIds: [history.id],
								userName: (id) =>
									users.find((u) => u.id === id)?.FullName ?? "",
							})
						: []
				}
				slug="payments-list-history"
				title={`Payment History: ${history?.receiptNumber ? `Receipt ${history.receiptNumber}` : (history?.pot ?? "")}`}
			/>
		</PageBody>
	);
}

const sumAmount = (rows: PaymentRow[]) =>
	rows.reduce((s, r) => s + r.amount, 0);
const receipts = (n: number) => `${n} ${n === 1 ? "receipt" : "receipts"}`;

/** Three figures above the tabs (v5): the deposit queue first and loudest, then what reached the bank this month,
 *  then returned receipts. Same status rule as the tabs (`paymentStatus`, SCR-PAY-06); Deposited this month reads
 *  the date of the deposit slip the receipt is on (Deposit.Date). */
function PaymentsSummary({
	rows,
	isAdmin,
}: {
	rows: PaymentRow[];
	isAdmin: boolean;
}) {
	const deposits = useDeposits();
	const month = localDate().slice(0, 7);
	const undeposited = rows.filter((r) => r.status === "Undeposited");
	const returned = rows.filter((r) => r.status === "Returned");
	const depositedThisMonth = useMemo(() => {
		const inMonth = new Set(
			deposits.filter((d) => d.Date.slice(0, 7) === month).map((d) => d.id),
		);
		return rows.filter(
			(r) =>
				r.status === "Deposited" &&
				r.payment.fkDepositID !== undefined &&
				inMonth.has(r.payment.fkDepositID),
		);
	}, [deposits, rows, month]);
	return (
		<StatStrip
			aria-label="Payment totals"
			columns={3}
			data-testid="pnl-payments-list-summary"
		>
			<StatTile
				count={undeposited.length}
				data-testid="pnl-payments-list-summary-undeposited"
				emphasis
				hint={
					undeposited.length > 0
						? `${receipts(undeposited.length)} to deposit`
						: "Nothing to deposit"
				}
				href={isAdmin ? "/payments/deposits" : undefined}
				icon={<Inbox strokeWidth={1.75} />}
				label="Undeposited"
				size="sm"
				tone="warning"
				value={formatMoney(sumAmount(undeposited))}
			/>
			<StatTile
				data-testid="pnl-payments-list-summary-deposited-month"
				hint={receipts(depositedThisMonth.length)}
				icon={<Banknote strokeWidth={1.75} />}
				label="Deposited this month"
				size="sm"
				tone="brand"
				value={formatMoney(sumAmount(depositedThisMonth))}
			/>
			<StatTile
				count={returned.length}
				data-testid="pnl-payments-list-summary-returned"
				emphasis={returned.length > 0}
				hint={
					returned.length > 0
						? `${receipts(returned.length)} (NSF)`
						: "No returned receipt"
				}
				icon={<Undo2 strokeWidth={1.75} />}
				label="Returned"
				size="sm"
				tone="danger"
				value={formatMoney(sumAmount(returned))}
			/>
		</StatStrip>
	);
}
