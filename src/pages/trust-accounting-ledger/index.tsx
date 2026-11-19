"use client";

import { ArrowDownToLine, ArrowUpFromLine, Landmark, Plus } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { type ReactNode, useEffect, useMemo, useState } from "react";
import { historyRows, logAudit, useAuditEntries } from "@/entities/audit-entry";
import { getBankAccount } from "@/entities/bank-account";
import { useBankAccountReconcileds } from "@/entities/bank-account-reconciled";
import { useCases } from "@/entities/case";
import { useClients } from "@/entities/client";
import {
	createClientTrustTransaction,
	updateClientTrustTransaction,
	useClientTrustTransactions,
} from "@/entities/client-trust-transaction";
import { useClientTrustTransactionStatuses } from "@/entities/client-trust-transaction-status";
import {
	allClientTrustTransactionTickets,
	createClientTrustTransactionTickets,
	useClientTrustTransactionTickets,
} from "@/entities/client-trust-transaction-tickets";
import { useClientTrustTransfers } from "@/entities/client-trust-transfer";
import { getCost, updateCost } from "@/entities/cost";
import { allPayments, updatePayment } from "@/entities/payment";
import { allPaymentBillables } from "@/entities/payment-billable";
import { allPaymentCosts } from "@/entities/payment-cost";
import {
	allSnapShots,
	createSnapShot,
	openSnapshot,
} from "@/entities/snap-shot";
import { useTickets } from "@/entities/ticket";
import {
	getTicketBillable,
	updateTicketBillable,
} from "@/entities/ticket-billable";
import { useUsers } from "@/entities/user";
import { TrustAccountingAdjustDialog } from "@/features/trust-accounting-adjust";
import { TrustAccountingDisbursementDialog } from "@/features/trust-accounting-disbursement";
import { TrustAccountingOpeningDialog } from "@/features/trust-accounting-opening";
import { TrustAccountingReceiptDialog } from "@/features/trust-accounting-receipt";
import { TrustAccountingRefundDialog } from "@/features/trust-accounting-refund";
import { TrustAccountingTransferDialog } from "@/features/trust-accounting-transfer";
import { formatDate, formatMoney, localDate } from "@/shared/lib/format";
import { MESSAGE_PARTS, msg } from "@/shared/lib/messages";
import { lastReconciledDate } from "@/shared/lib/reconcile";
import { useSession } from "@/shared/lib/session";
import {
	effectiveAmounts,
	entryCode,
	type TrustEntry,
	type TrustEntryTicket,
	trustLiabilities,
} from "@/shared/lib/trust-balance";
import { useDialogParam } from "@/shared/lib/use-dialog-param";
import {
	Badge,
	type BadgeTone,
	Banner,
	Button,
	Checkbox,
	type Column,
	type Crumb,
	DataTable,
	DateCell,
	DateRangePicker,
	type DateRangePickerProps,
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
	type BalanceRow,
	type DisbursementRow,
	formatE08,
	NotifyDialog,
	type ReceiptRow,
	useBalanceRows,
	useDisbursementRows,
	useReceiptRows,
	useTrustBalances,
	useTrustCheck,
} from "@/widgets/trust-accounting-core";

type LedgerTab = "receipts" | "disbursements" | "balances";
type DateRange = NonNullable<DateRangePickerProps["value"]>;

const RECEIPT_CLEAR = ["client", "ticket", "case", "entry", "returnTo"];
const ADMIN_DIALOGS = [
	"trust-accounting-disbursement",
	"trust-accounting-adjust",
	"trust-accounting-refund",
	"trust-accounting-transfer",
	"trust-accounting-opening",
];
const ALL = "all";
const NSF_CODES = ["cheque", "credit_card", "debit"];

const receiptTone: Record<ReceiptRow["state"], BadgeTone> = {
	Effective: "open",
	Reversed: "closed",
	Bounced: "danger",
};
const transferTone: Record<DisbursementRow["state"], BadgeTone> = {
	Outstanding: "warning",
	Cleared: "open",
	Undone: "closed",
};

function inRange(date: string, range: DateRange | null): boolean {
	if (!range) return true;
	const day = date.slice(0, 10);
	return day >= range.start.toString() && day <= range.end.toString();
}

function dir(sort: SortDescriptor): number {
	return sort.direction === "ascending" ? 1 : -1;
}

/** A path inside the app (starts with one "/"): the only kind of `returnTo` we follow. */
function safePath(path: string | null | undefined): string | undefined {
	return path?.startsWith("/") && !path.startsWith("//") ? path : undefined;
}

function Money({ value }: { value: number }) {
	return value < 0 ? (
		<span className="text-danger font-medium tabular-nums">
			{formatMoney(value)}
		</span>
	) : (
		<MoneyCell value={value} />
	);
}

/** One line that says which receipt a reason dialog is about: client, amount, payment type. */
function receiptContext(r: ReceiptRow): string {
	return `${r.client} · ${formatMoney(r.amount)} · ${r.type}`;
}

function ClientLink({
	id,
	name,
	scope,
}: {
	id: string;
	name: string;
	scope: string;
}) {
	return (
		<Link
			data-testid={`trust-accounting-${scope}-link-client`}
			href={`/clients/${id}`}
		>
			{name}
		</Link>
	);
}

/** Trust ledger (SCR-TRU-09): receipts, disbursement orders and balances per ticket in one page, with the
 *  trust dialogs of SCR-TRU-01, 02, 04, 05, 06, 07 opened from it. ROLE-STAFF sees only the receipts of the case or
 *  client they came from. */
export default function TrustAccountingLedgerPage() {
	const router = useRouter();
	const params = useSearchParams();
	const session = useSession();
	const role = session?.role;
	const isAdmin = role === "ROLE-ADMIN";
	const userId = session?.id ?? "";
	const users = useUsers();
	const tickets = useTickets();
	const cases = useCases();
	const clients = useClients();
	const audit = useAuditEntries();
	const entries = useClientTrustTransactions();
	const entryTickets = useClientTrustTransactionTickets();
	const statuses = useClientTrustTransactionStatuses();
	const transfers = useClientTrustTransfers();
	const closed = useBankAccountReconcileds();
	const trustBalances = useTrustBalances();
	const check = useTrustCheck();

	const receiptRows = useReceiptRows();
	const disbursementRows = useDisbursementRows();
	const balanceRows = useBalanceRows();

	const tabParam = params?.get("tab");
	const tab: LedgerTab = !isAdmin
		? "receipts"
		: tabParam === "disbursements" || tabParam === "balances"
			? tabParam
			: "receipts";
	const shortfallsOnly = params?.get("shortfalls") === "1";
	const caseParam = params?.get("case") ?? undefined;
	const ticketParam = params?.get("ticket") ?? undefined;
	const clientParam = params?.get("client") ?? undefined;
	const returnTo = safePath(params?.get("returnTo"));

	const receiptDialog = useDialogParam("trust-accounting-receipt", {
		clear: RECEIPT_CLEAR,
	});
	const disbursementDialog = useDialogParam("trust-accounting-disbursement", {
		clear: ["ticket", "returnTo"],
	});
	const adjustDialog = useDialogParam("trust-accounting-adjust", {
		clear: ["entry"],
	});
	const refundDialog = useDialogParam("trust-accounting-refund", {
		clear: ["ticket"],
	});
	const transferDialog = useDialogParam("trust-accounting-transfer", {
		clear: ["ticket"],
	});
	const openingDialog = useDialogParam("trust-accounting-opening", {
		clear: ["ticket"],
	});

	const [receiptQuery, setReceiptQuery] = useState("");
	const [disbursementQuery, setDisbursementQuery] = useState("");
	const [balanceQuery, setBalanceQuery] = useState("");
	const [range, setRange] = useState<DateRange | null>(null);
	const [status, setStatus] = useState<string>(ALL);
	const [receiptSort, setReceiptSort] = useState<SortDescriptor>({
		column: "date",
		direction: "descending",
	});
	const [disbursementSort, setDisbursementSort] = useState<SortDescriptor>({
		column: "date",
		direction: "descending",
	});
	const [balanceSort, setBalanceSort] = useState<SortDescriptor>({
		column: "book",
		direction: "ascending",
	});
	const [notifyId, setNotifyId] = useState<string | undefined>();
	const [afterNotify, setAfterNotify] = useState<string | undefined>();
	const [history, setHistory] = useState<
		{ title: string; entity: string; id: string } | undefined
	>();
	const [voidReceipt, setVoidReceipt] = useState<ReceiptRow | null>(null);
	const [nsfReceipt, setNsfReceipt] = useState<ReceiptRow | null>(null);
	const [undoNsf, setUndoNsf] = useState<ReceiptRow | null>(null);
	const [voidTransfer, setVoidTransfer] = useState<DisbursementRow | null>(
		null,
	);

	// A role without the permission that opens an admin-only dialog by URL: the dialog closes (it renders nothing).
	const openDialog = params?.get("dialog");
	useEffect(() => {
		if (role && !isAdmin && openDialog && ADMIN_DIALOGS.includes(openDialog)) {
			const next = new URLSearchParams(params?.toString() ?? "");
			next.delete("dialog");
			next.delete("ticket");
			const qs = next.toString();
			router.replace(qs ? `/trust-accounting?${qs}` : "/trust-accounting", {
				scroll: false,
			});
		}
	}, [role, isAdmin, openDialog, params, router]);

	const setParam = (patch: Record<string, string | undefined>) => {
		const next = new URLSearchParams(params?.toString() ?? "");
		for (const [k, v] of Object.entries(patch)) {
			if (v === undefined) next.delete(k);
			else next.set(k, v);
		}
		const qs = next.toString();
		router.replace(qs ? `/trust-accounting?${qs}` : "/trust-accounting", {
			scroll: false,
		});
	};
	const changeTab = (id: string) => {
		setStatus(ALL);
		setRange(null);
		setParam({
			tab: id === "receipts" ? undefined : id,
			shortfalls: undefined,
		});
	};

	// ── Where ROLE-STAFF came from (client, case or ticket) ─────────────────────────────────────
	const ticketCase = tickets.find((t) => t.id === ticketParam);
	const contextCaseId = caseParam ?? ticketCase?.fkTicketFileNumberID;
	const backTarget =
		returnTo ??
		(contextCaseId
			? `/cases/${contextCaseId}`
			: clientParam
				? `/clients/${clientParam}`
				: undefined);
	const hasContext = Boolean(contextCaseId || clientParam);
	const staffRows = useMemo(() => {
		if (isAdmin) return receiptRows;
		if (contextCaseId)
			return receiptRows.filter((r) => r.caseIds.includes(contextCaseId));
		if (clientParam)
			return receiptRows.filter((r) => r.clientId === clientParam);
		return [];
	}, [isAdmin, receiptRows, contextCaseId, clientParam]);

	// ── Receipts ────────────────────────────────────────────────────────────────────────────────
	const receiptQ = receiptQuery.trim().toLowerCase();
	const receipts = useMemo(() => {
		const rows = staffRows.filter(
			(r) =>
				(status === ALL || r.state === status) &&
				inRange(r.date, range) &&
				(!receiptQ ||
					String(r.receiptNumber ?? "").includes(receiptQ) ||
					r.client.toLowerCase().includes(receiptQ) ||
					r.tickets.toLowerCase().includes(receiptQ) ||
					(r.entry.ChequeNumber ?? "").toLowerCase().includes(receiptQ) ||
					(r.entry.PaymentReceivedFrom ?? "").toLowerCase().includes(receiptQ)),
		);
		const d = dir(receiptSort);
		return [...rows].sort((a, b) => {
			if (receiptSort.column === "amount") return d * (a.amount - b.amount);
			if (receiptSort.column === "receipt")
				return d * ((a.receiptNumber ?? 0) - (b.receiptNumber ?? 0));
			return d * a.date.localeCompare(b.date);
		});
	}, [staffRows, status, range, receiptQ, receiptSort]);

	const receiptColumns: Column<ReceiptRow>[] = [
		{
			id: "receipt",
			name: "Receipt #",
			width: 112,
			isRowHeader: true,
			allowsSorting: true,
			render: (r) =>
				r.receiptNumber === undefined ? null : (
					<Link
						data-testid="trust-accounting-receipts-link-receipt"
						onPress={() => openSnapshot(r.entry.fkSnapshotID)}
					>
						<Mono>{r.receiptNumber}</Mono>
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
			id: "client",
			name: "Client",
			wrap: true,
			render: (r) => (
				<ClientLink id={r.clientId} name={r.client} scope="receipts" />
			),
		},
		{
			id: "tickets",
			name: "Tickets",
			width: 152,
			wrap: true,
			render: (r) => <Mono>{r.tickets}</Mono>,
		},
		{ id: "type", name: "Type", width: 160, wrap: true, render: (r) => r.type },
		{
			id: "amount",
			name: "Amount",
			width: 128,
			align: "right",
			allowsSorting: true,
			render: (r) => <MoneyCell value={r.amount} />,
		},
		{
			id: "deposit",
			name: "Deposit",
			width: 88,
			render: (r) =>
				r.depositNumber === undefined ? null : <Mono>{r.depositNumber}</Mono>,
		},
		{
			id: "status",
			name: "Status",
			width: 120,
			render: (r) => <Badge tone={receiptTone[r.state]}>{r.state}</Badge>,
		},
	];

	// ── Disbursements ───────────────────────────────────────────────────────────────────────────
	const disbursementQ = disbursementQuery.trim().toLowerCase();
	const disbursements = useMemo(() => {
		const rows = disbursementRows.filter(
			(r) =>
				(status === ALL || r.state === status) &&
				inRange(r.date, range) &&
				(!disbursementQ ||
					String(r.voucherNumber).includes(disbursementQ) ||
					r.recipient.toLowerCase().includes(disbursementQ) ||
					(r.transfer.ChequeNumber ?? "")
						.toLowerCase()
						.includes(disbursementQ)),
		);
		const d = dir(disbursementSort);
		return [...rows].sort((a, b) => {
			if (disbursementSort.column === "amount")
				return d * (a.amount - b.amount);
			if (disbursementSort.column === "voucher")
				return d * (a.voucherNumber - b.voucherNumber);
			return d * a.date.localeCompare(b.date);
		});
	}, [disbursementRows, status, range, disbursementQ, disbursementSort]);

	const disbursementColumns: Column<DisbursementRow>[] = [
		{
			id: "voucher",
			name: "Voucher #",
			width: 112,
			isRowHeader: true,
			allowsSorting: true,
			render: (r) => (
				<Link
					data-testid="trust-accounting-disbursements-link-voucher"
					onPress={() => openSnapshot(r.transfer.fkSnapshotID)}
				>
					<Mono>{r.voucherNumber}</Mono>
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
			id: "purpose",
			name: "Purpose",
			width: 136,
			render: (r) => <Badge tone="neutral">{r.purpose}</Badge>,
		},
		{ id: "recipient", name: "Recipient", render: (r) => r.recipient },
		{ id: "method", name: "Method", width: 136, render: (r) => r.method },
		{
			id: "amount",
			name: "Amount",
			width: 128,
			align: "right",
			allowsSorting: true,
			render: (r) => <MoneyCell value={r.amount} />,
		},
		{ id: "account", name: "Account", render: (r) => r.account },
		{
			id: "status",
			name: "Status",
			width: 120,
			render: (r) => <Badge tone={transferTone[r.state]}>{r.state}</Badge>,
		},
	];

	// ── Balances ────────────────────────────────────────────────────────────────────────────────
	const balanceQ = balanceQuery.trim().toLowerCase();
	const shortfallCount = balanceRows.filter((r) => r.isShortfall).length;
	const balances = useMemo(() => {
		const rows = balanceRows.filter(
			(r) =>
				(!shortfallsOnly || r.isShortfall) &&
				(!balanceQ ||
					r.pot.toLowerCase().includes(balanceQ) ||
					r.client.toLowerCase().includes(balanceQ)),
		);
		const d = dir(balanceSort);
		return [...rows].sort((a, b) => {
			if (balanceSort.column === "available")
				return d * (a.available - b.available);
			if (balanceSort.column === "offence")
				return d * a.pot.localeCompare(b.pot);
			return d * (a.book - b.book);
		});
	}, [balanceRows, shortfallsOnly, balanceQ, balanceSort]);

	const balanceColumns: Column<BalanceRow>[] = [
		{
			id: "offence",
			name: "Offence #",
			width: 136,
			isRowHeader: true,
			allowsSorting: true,
			render: (r) => (
				<Link
					data-testid="trust-accounting-balances-link-offence"
					href={`/cases/${r.caseId}?dialog=cases-ticket&ticket=${r.ticketId}`}
				>
					<Mono>{r.pot}</Mono>
				</Link>
			),
		},
		{
			id: "client",
			name: "Client",
			wrap: true,
			render: (r) => (
				<ClientLink id={r.clientId} name={r.client} scope="balances" />
			),
		},
		{
			id: "case-file",
			name: "Case File #",
			width: 120,
			render: (r) => <Mono>{r.fileNumber ?? ""}</Mono>,
		},
		{
			id: "book",
			name: "Book Balance",
			width: 144,
			align: "right",
			allowsSorting: true,
			render: (r) => <Money value={r.book} />,
		},
		{
			id: "available",
			name: "Available Balance",
			width: 168,
			align: "right",
			allowsSorting: true,
			render: (r) => (
				<span className="inline-flex items-baseline justify-end gap-0.5">
					<Money value={r.available} />
					{r.hasUnavailable ? (
						<span title="Includes funds in trust that are not available yet.">
							<span aria-hidden="true">*</span>
							<span className="sr-only">
								Includes funds in trust that are not available yet.
							</span>
						</span>
					) : null}
				</span>
			),
		},
		{
			id: "status",
			name: "Status",
			width: 120,
			render: (r) =>
				r.isShortfall ? <Badge tone="danger">Shortfall</Badge> : null,
		},
	];

	// ── History ─────────────────────────────────────────────────────────────────────────────────
	const historyData = useMemo(
		() =>
			history
				? historyRows(audit, {
						entity: history.entity,
						recordIds: [history.id],
						userName: (id) => users.find((u) => u.id === id)?.FullName ?? "",
					})
				: [],
		[history, audit, users],
	);

	const notifyTransfer = disbursementRows.find(
		(r) => r.id === notifyId,
	)?.transfer;

	// ── Writes: void, NSF, undo NSF, reprint, void disbursement ─────────────────────────────────
	const stampNow = () => {
		const now = new Date();
		const hhmm = `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
		return {
			today: localDate(now),
			hhmm,
			stamp: `${localDate(now)}T${hhmm}:00`,
		};
	};
	/** MSG_GLOBAL_E27 text when `date` is not after the last reconciliation of the account (CBR-09). */
	const lockedMessage = (
		accountId: string,
		date: string,
	): string | undefined => {
		const account = getBankAccount(accountId);
		const last = account ? lastReconciledDate(account, closed) : undefined;
		if (!last || date > last) return undefined;
		const [head = "", , tail = ""] = MESSAGE_PARTS.MSG_GLOBAL_E27 ?? [];
		return `${head} ${formatDate(last)}${tail}`;
	};
	const statusId = (code: string, fallback: string) =>
		statuses.find((s) => s.SystemCode === code)?.id ?? fallback;
	const linesOf = (entryId: string): TrustEntryTicket[] =>
		allClientTrustTransactionTickets().filter(
			(l) => l.fkClientTrustTransactionID === entryId,
		);

	const confirmVoidReceipt = (reason: string): boolean | undefined => {
		const row = voidReceipt;
		if (!row) return;
		const live = receiptRows.find((r) => r.id === row.id);
		if (live?.state !== "Effective") {
			toast.error(msg("MSG_TRU_E08"));
			return false;
		}
		const { today, stamp } = stampNow();
		const locked = lockedMessage(row.entry.fkBankAccountID, today);
		if (locked) {
			toast.error(locked);
			return false;
		}
		const eff = effectiveAmounts(row.entry, entries, entryTickets, statuses);
		const tmp: TrustEntry = {
			id: "tmp-void",
			fkClientID: row.entry.fkClientID,
			fkClientTrustTransactionStatusID: statusId("trust-reversal", "cts-0004"),
			fkBankAccountID: row.entry.fkBankAccountID,
			TimeStamp: today,
			Credit: 0,
			Debit: eff.total,
			fkReversedEntryID: row.entry.id,
			ynCleared: false,
		};
		const short = check(
			{
				entries: [tmp],
				lines: [...eff.byTicket].map(([id, amount]) => ({
					fkClientTrustTransactionID: "tmp-void",
					fkTicketID: id,
					Amount: amount,
				})),
			},
			[...eff.byTicket.keys()],
		)[0];
		if (short) {
			toast.error(formatE08(short));
			return false;
		}
		const saved = createClientTrustTransaction({
			fkClientID: row.entry.fkClientID,
			fkClientTrustTransactionStatusID: tmp.fkClientTrustTransactionStatusID,
			fkBankAccountID: row.entry.fkBankAccountID,
			fkOfficeReceivingPaymentID: row.entry.fkOfficeReceivingPaymentID,
			DateTimeStamp: stamp,
			TimeStamp: today,
			Credit: 0,
			Debit: eff.total,
			fkReversedEntryID: row.entry.id,
			Reason: reason,
			ynCleared: false,
			ynClearedByDeposit: false,
			fkUserID: userId,
		});
		for (const [id, amount] of eff.byTicket)
			createClientTrustTransactionTickets({
				fkClientTrustTransactionID: saved.id,
				fkTicketID: id,
				Amount: amount,
			});
		logAudit({
			entity: "ClientTrustTransaction",
			recordId: row.entry.id,
			action: "Reversed",
			reason,
			userId,
		});
		toast.success("Receipt voided");
		return undefined;
	};

	const correctedTickets = (entryId: string): string[] => {
		const out = new Set<string>();
		for (const t of transfers.filter((x) => x.fkCorrectsEntryID === entryId))
			for (const e of entries.filter(
				(x) =>
					x.fkClientTrustTransferID === t.id &&
					entryCode(x, statuses) === "trust-transfer-in",
			))
				for (const l of entryTickets.filter(
					(x) => x.fkClientTrustTransactionID === e.id,
				))
					out.add(
						tickets.find((tk) => tk.id === l.fkTicketID)?.POT ?? l.fkTicketID,
					);
		return [...out];
	};

	const confirmNsf = (reason: string): boolean | undefined => {
		const row = nsfReceipt;
		if (!row) return;
		const live = receiptRows.find((r) => r.id === row.id);
		if (live?.state !== "Effective") {
			toast.error(msg("MSG_TRU_E08"));
			return false;
		}
		if (
			!live.paymentCode ||
			!NSF_CODES.includes(live.paymentCode) ||
			!live.depositNumber
		) {
			toast.error(msg("MSG_GLOBAL_E21"));
			return false;
		}
		const { today, hhmm, stamp } = stampNow();
		const locked = lockedMessage(row.entry.fkBankAccountID, today);
		if (locked) {
			toast.error(locked);
			return false;
		}
		const eff = effectiveAmounts(row.entry, entries, entryTickets, statuses);
		const number = row.receiptNumber;
		const snap = createSnapShot({
			FileName: Math.max(0, ...allSnapShots().map((s) => s.FileName)) + 1,
			FileNameFull: `trust-receipt-${number}-bounced.pdf`,
			ReportName: `Trust Receipt ${number} (Bounced)`,
			ReportCode: "trust-receipt-bounced",
			DateCreated: today,
			TimeCreated: hhmm,
			ynIsPDF: true,
			ynArchived: false,
			fkUserID: userId,
			ynDeleted: false,
		});
		const saved = createClientTrustTransaction({
			fkClientID: row.entry.fkClientID,
			fkClientTrustTransactionStatusID: statusId("trust-nsf", "cts-0005"),
			fkBankAccountID: row.entry.fkBankAccountID,
			fkOfficeReceivingPaymentID: row.entry.fkOfficeReceivingPaymentID,
			DateTimeStamp: stamp,
			TimeStamp: today,
			Credit: 0,
			Debit: eff.total,
			fkReversedEntryID: row.entry.id,
			DateBounced: today,
			Reason: reason,
			ynCleared: false,
			ynClearedByDeposit: false,
			fkUserID: userId,
			fkSnapshotID: snap.id,
		});
		for (const [id, amount] of eff.byTicket)
			createClientTrustTransactionTickets({
				fkClientTrustTransactionID: saved.id,
				fkTicketID: id,
				Amount: amount,
			});
		logAudit({
			entity: "ClientTrustTransaction",
			recordId: row.entry.id,
			action: "NSF",
			reason,
			userId,
		});
		toast.success("NSF recorded");
		// NSF does not check CBR-16: a ticket left below zero is a shortfall, reported at once
		if (
			[...eff.byTicket].some(
				([id, amount]) => (trustBalances.get(id)?.book ?? 0) - amount < 0,
			)
		)
			toast.warning(msg("MSG_GLOBAL_W01"));
		return undefined;
	};

	const confirmUndoNsf = (reason: string): boolean | undefined => {
		const row = undoNsf;
		if (!row) return;
		const live = receiptRows.find((r) => r.id === row.id);
		if (live?.state !== "Bounced" || !live.nsfEntryId) {
			toast.error(msg("MSG_TRU_E08"));
			return false;
		}
		const nsf = entries.find((e) => e.id === live.nsfEntryId);
		if (!nsf) return false;
		const { today, stamp } = stampNow();
		const saved = createClientTrustTransaction({
			fkClientID: nsf.fkClientID,
			fkClientTrustTransactionStatusID: statusId(
				"trust-nsf-reversal",
				"cts-0006",
			),
			fkBankAccountID: nsf.fkBankAccountID,
			fkOfficeReceivingPaymentID: row.entry.fkOfficeReceivingPaymentID,
			DateTimeStamp: stamp,
			TimeStamp: today,
			Credit: nsf.Debit,
			Debit: 0,
			fkReversedEntryID: nsf.id,
			Reason: reason,
			ynCleared: false,
			ynClearedByDeposit: false,
			fkUserID: userId,
		});
		for (const l of linesOf(nsf.id))
			createClientTrustTransactionTickets({
				fkClientTrustTransactionID: saved.id,
				fkTicketID: l.fkTicketID,
				Amount: l.Amount,
			});
		logAudit({
			entity: "ClientTrustTransaction",
			recordId: row.entry.id,
			action: "Updated",
			field: "Status",
			oldValue: "Bounced",
			newValue: "Effective",
			reason,
			userId,
		});
		toast.success("NSF undone");
		return undefined;
	};

	const reprint = (row: ReceiptRow) => {
		const { today, hhmm } = stampNow();
		const number = row.receiptNumber;
		const snap = createSnapShot({
			FileName: Math.max(0, ...allSnapShots().map((s) => s.FileName)) + 1,
			FileNameFull: `trust-receipt-${number}.pdf`,
			ReportName: `Trust Receipt ${number}`,
			ReportCode: "trust-receipt",
			DateCreated: today,
			TimeCreated: hhmm,
			ynIsPDF: true,
			ynArchived: false,
			fkUserID: userId,
			ynDeleted: false,
		});
		updateClientTrustTransaction(row.entry.id, { fkSnapshotID: snap.id });
		logAudit({
			entity: "ClientTrustTransaction",
			recordId: row.entry.id,
			action: "Updated",
			field: "fkSnapshotID",
			userId,
		});
		toast.success("Receipt reprinted");
	};

	const confirmVoidTransfer = (reason: string): boolean | undefined => {
		const row = voidTransfer;
		if (!row) return;
		const t = row.transfer;
		const live = disbursementRows.find((r) => r.id === row.id);
		if (live?.state !== "Outstanding") {
			toast.error(
				msg(live?.state === "Cleared" ? "MSG_TRU_E13" : "MSG_TRU_E08"),
			);
			return false;
		}
		if (t.DateCleared) {
			toast.error(msg("MSG_TRU_E13"));
			return false;
		}
		if (t.fkDepositID) {
			toast.error(msg("MSG_TRU_E14"));
			return false;
		}
		const { today, stamp } = stampNow();
		const locked = lockedMessage(t.fkTrustBankAccountID, today);
		if (locked) {
			toast.error(locked);
			return false;
		}
		const originals = entries.filter(
			(e) =>
				e.fkClientTrustTransferID === t.id &&
				["trust-payout", "trust-transfer-in"].includes(
					entryCode(e, statuses) ?? "",
				),
		);
		const reversalStatus = statusId("trust-reversal", "cts-0004");
		const tmpEntries: TrustEntry[] = originals.map((e, i) => ({
			id: `tmp-void-${i}`,
			fkClientID: e.fkClientID,
			fkClientTrustTransactionStatusID: reversalStatus,
			fkBankAccountID: e.fkBankAccountID,
			TimeStamp: today,
			Credit: e.Debit,
			Debit: e.Credit,
			fkReversedEntryID: e.id,
			ynCleared: false,
		}));
		const tmpLines = originals.flatMap((e, i) =>
			linesOf(e.id).map((l) => ({
				fkClientTrustTransactionID: `tmp-void-${i}`,
				fkTicketID: l.fkTicketID,
				Amount: l.Amount,
			})),
		);
		const short = check({ entries: tmpEntries, lines: tmpLines }, [
			...new Set(tmpLines.map((l) => l.fkTicketID)),
		])[0];
		if (short) {
			toast.error(formatE08(short));
			return false;
		}
		for (const e of originals) {
			const saved = createClientTrustTransaction({
				fkClientID: e.fkClientID,
				fkClientTrustTransactionStatusID: reversalStatus,
				fkBankAccountID: e.fkBankAccountID,
				fkOfficeReceivingPaymentID: e.fkOfficeReceivingPaymentID,
				DateTimeStamp: stamp,
				TimeStamp: today,
				Credit: e.Debit,
				Debit: e.Credit,
				fkReversedEntryID: e.id,
				Reason: reason,
				ynCleared: false,
				ynClearedByDeposit: false,
				fkUserID: userId,
			});
			for (const l of linesOf(e.id))
				createClientTrustTransactionTickets({
					fkClientTrustTransactionID: saved.id,
					fkTicketID: l.fkTicketID,
					Amount: l.Amount,
				});
		}
		// a fee payment also voids its trust-fee payments and gives the allocation back (REQ-TRU-09)
		for (const p of allPayments().filter(
			(x) => x.fkTransferID === t.id && !x.ynVoid,
		)) {
			updatePayment(p.id, {
				ynVoid: true,
				VoidReason: reason,
				VoidDate: today,
				fkVoidUserID: userId,
			});
			for (const pb of allPaymentBillables().filter(
				(x) => x.fkPaymentID === p.id,
			)) {
				const fee = getTicketBillable(pb.fkBillableID);
				if (fee)
					updateTicketBillable(fee.id, {
						TotalPaid: Math.round((fee.TotalPaid - pb.AmountPaid) * 100) / 100,
					});
			}
			for (const pc of allPaymentCosts().filter(
				(x) => x.fkPaymentID === p.id,
			)) {
				const cost = getCost(pc.fkCostID);
				if (cost)
					updateCost(cost.id, {
						Balance: Math.round((cost.Balance + pc.AmountPaid) * 100) / 100,
					});
			}
		}
		logAudit({
			entity: "ClientTrustTransfer",
			recordId: t.id,
			action: "Voided",
			reason,
			userId,
		});
		toast.success("Disbursement voided");
		return undefined;
	};

	// ── Header ──────────────────────────────────────────────────────────────────────────────────
	const more: PageHeaderMoreItem[] = isAdmin
		? [
				{
					id: "refund",
					label: "Refund",
					"data-testid": "trust-accounting-ledger-btn-refund",
					onAction: refundDialog.open,
				},
				{
					id: "transfer",
					label: "Transfer",
					"data-testid": "trust-accounting-ledger-btn-transfer",
					onAction: transferDialog.open,
				},
				{
					id: "opening",
					label: "Opening Balance",
					"data-testid": "trust-accounting-ledger-btn-opening-balance",
					onAction: openingDialog.open,
				},
				{
					id: "deposits",
					label: "Trust Deposits",
					"data-testid": "trust-accounting-ledger-btn-trust-deposits",
					href: "/trust-accounting/deposits",
				},
				{
					id: "reports",
					label: "Trust Reports",
					"data-testid": "trust-accounting-ledger-btn-trust-reports",
					href: "/trust-accounting/reports",
				},
			]
		: [];

	const closeReceipt = () => {
		// Save and Cancel go back to where the dialog was opened from (returnTo, or Client/Case for ROLE-STAFF).
		const isEdit = Boolean(params?.get("entry"));
		const target = isEdit ? undefined : isAdmin ? returnTo : backTarget;
		if (target) router.push(target);
		else receiptDialog.close();
	};

	const closeDisbursement = (r: { saved: boolean; transferId?: string }) => {
		if (r.saved && r.transferId) {
			// "Clients to Notify" of the new order opens first; closing it goes back to returnTo
			setAfterNotify(returnTo);
			setNotifyId(r.transferId);
			disbursementDialog.close();
		} else if (returnTo) router.push(returnTo);
		else disbursementDialog.close();
	};

	// ROLE-STAFF reached this page from a Client or Case screen: the way back is a breadcrumb path
	const crumbClient = clients.find(
		(c) => c.id === (clientParam ?? ticketCase?.fkClientID),
	);
	const crumbCase = cases.find((c) => c.id === contextCaseId);
	const staffCrumbs: Crumb[] | undefined =
		!isAdmin && backTarget
			? [
					contextCaseId
						? { label: "Cases", href: "/cases" }
						: { label: "Clients", href: "/clients" },
					{
						label: contextCaseId
							? String(crumbCase?.FileNumber ?? "Case")
							: crumbClient
								? crumbClient.FirstName
									? `${crumbClient.FirstName} ${crumbClient.Lastname}`
									: crumbClient.Lastname
								: "Client",
						href: backTarget,
					},
					{ label: "Trust Payments" },
				]
			: undefined;

	const receiptEmpty = receiptQuery.trim()
		? `No record matches "${receiptQuery.trim()}".`
		: !isAdmin && !hasContext
			? "Open a case or a client and use Trust Payment to see its receipts."
			: "No trust receipts yet.";

	const counts = {
		receipts: staffRows.length,
		disbursements: disbursementRows.length,
		balances: balanceRows.length,
	};

	// Date Range and Status filter only the table of their tab: they sit in its toolbar, under the tab strip.
	const statusFilters = (statusItems: string[]): ReactNode => (
		<div className="flex items-end gap-4">
			<div className="w-64">
				<DateRangePicker
					data-testid="input-trust-accounting-ledger-date-range"
					label="Date Range"
					onChange={setRange}
					value={range}
				/>
			</div>
			<div className="w-48">
				<Select
					data-testid="select-trust-accounting-ledger-status"
					label="Status"
					onChange={(k) => setStatus(String(k))}
					options={[
						{ id: ALL, label: "All statuses" },
						...statusItems.map((s) => ({ id: s, label: s })),
					]}
					value={status}
				/>
			</div>
		</div>
	);

	return (
		<PageBody data-testid="page-trust-accounting-ledger" fill>
			<PageHeader
				breadcrumbs={staffCrumbs}
				className="pt-0"
				more={more}
				moreTestId="trust-accounting-ledger-btn-more"
				primary={
					<Button
						data-testid="trust-accounting-ledger-btn-trust-payment"
						onPress={receiptDialog.open}
						variant="primary"
					>
						<Plus aria-hidden="true" className="-ml-1 size-4" strokeWidth={2} />
						Trust Payment
					</Button>
				}
				secondary={
					isAdmin
						? [
								<Button
									data-testid="trust-accounting-ledger-btn-trust-disbursement"
									key="disbursement"
									onPress={disbursementDialog.open}
									variant="secondary"
								>
									<Plus
										aria-hidden="true"
										className="-ml-1 size-4"
										strokeWidth={2}
									/>
									Trust Disbursement
								</Button>,
							]
						: undefined
				}
				title="Trust Accounting"
			>
				{isAdmin ? (
					<TrustSummary
						disbursements={disbursementRows}
						entries={entries}
						entryTickets={entryTickets}
						receipts={receiptRows}
					/>
				) : null}
			</PageHeader>
			{isAdmin && shortfallCount > 0 ? (
				<div className="mb-4 shrink-0">
					<Banner
						action={
							tab === "balances" && shortfallsOnly ? undefined : (
								<Button
									data-testid="trust-accounting-ledger-btn-show-shortfalls"
									onPress={() => setParam({ tab: "balances", shortfalls: "1" })}
									variant="secondary"
								>
									Show shortfalls
								</Button>
							)
						}
						data-testid="banner-trust-accounting-ledger-shortfalls"
						title={`${shortfallCount} ${shortfallCount === 1 ? "ticket" : "tickets"} in shortfall. ${msg("MSG_GLOBAL_W01")}`}
						tone="warning"
					/>
				</div>
			) : null}
			{isAdmin ? (
				<div className="mb-4 shrink-0">
					<LedgerTabs counts={counts} onChange={changeTab} tab={tab} />
				</div>
			) : null}

			{tab === "receipts" ? (
				<DataTable
					aria-label="Receipts"
					columns={receiptColumns}
					data-testid="tbl-trust-accounting-receipts"
					dependencies={[receiptSort]}
					empty={
						<EmptyState
							data-testid="trust-accounting-receipts-empty"
							title={receiptEmpty}
						/>
					}
					fillHeight
					getRowId={(r) => r.id}
					key={isAdmin ? "admin" : "staff"}
					onRowAction={(r) => {
						if (!r.isOpening) openSnapshot(r.entry.fkSnapshotID);
					}}
					onSortChange={setReceiptSort}
					rowActions={[
						{
							id: "open-receipt",
							label: "Open Receipt PDF",
							isHidden: (r) => r.isOpening || !r.entry.fkSnapshotID,
							onAction: (r) => openSnapshot(r.entry.fkSnapshotID),
							"data-testid": "trust-accounting-receipts-btn-open-receipt",
						},
						{
							id: "open-bounced",
							label: "Open Bounced Receipt PDF",
							isHidden: (r) => r.state !== "Bounced",
							onAction: (r) => openSnapshot(r.bouncedSnapshotId),
							"data-testid": "trust-accounting-receipts-btn-open-bounced",
						},
						{
							id: "edit",
							label: "Edit",
							isHidden: (r) =>
								!isAdmin ||
								r.isOpening ||
								r.state !== "Effective" ||
								r.depositNumber !== undefined,
							onAction: (r) => receiptDialog.openWith({ entry: r.id }),
							"data-testid": "trust-accounting-receipts-btn-edit",
						},
						{
							id: "void",
							label: "Void",
							danger: true,
							isHidden: (r) =>
								!isAdmin || r.isOpening || r.state !== "Effective",
							onAction: (r) => setVoidReceipt(r),
							"data-testid": "trust-accounting-receipts-btn-void",
						},
						{
							id: "adjust",
							label: "Adjust",
							isHidden: (r) =>
								!isAdmin ||
								r.isOpening ||
								r.state !== "Effective" ||
								r.depositNumber === undefined,
							onAction: (r) => adjustDialog.openWith({ entry: r.id }),
							"data-testid": "trust-accounting-receipts-btn-adjust",
						},
						{
							id: "record-nsf",
							label: "Record NSF",
							isHidden: (r) =>
								!isAdmin ||
								r.isOpening ||
								r.state !== "Effective" ||
								!NSF_CODES.includes(r.paymentCode ?? "") ||
								r.depositNumber === undefined,
							onAction: (r) => setNsfReceipt(r),
							"data-testid": "trust-accounting-receipts-btn-record-nsf",
						},
						{
							id: "undo-nsf",
							label: "Undo NSF",
							isHidden: (r) => !isAdmin || r.state !== "Bounced",
							onAction: (r) => setUndoNsf(r),
							"data-testid": "trust-accounting-receipts-btn-undo-nsf",
						},
						{
							id: "reprint",
							label: "Reprint Receipt",
							isHidden: (r) =>
								!isAdmin || r.isOpening || r.state !== "Effective",
							onAction: reprint,
							"data-testid": "trust-accounting-receipts-btn-reprint",
						},
						{
							id: "history",
							label: "History",
							isHidden: () => !isAdmin,
							onAction: (r) =>
								setHistory({
									title: `Receipt History: ${r.receiptNumber ? `Receipt ${r.receiptNumber}` : r.client}`,
									entity: "ClientTrustTransaction",
									id: r.id,
								}),
							"data-testid": "trust-accounting-receipts-btn-history",
						},
					]}
					rowDataAttrs={(r) => ({
						"data-row": "trust-receipt",
						"data-entry-id": r.id,
					})}
					rows={receipts}
					search={{
						value: receiptQuery,
						onChange: setReceiptQuery,
						searchLabel: "Search",
						searchPlaceholder: "Receipt #, client or offence #",
					}}
					sortDescriptor={receiptSort}
					toolbarStart={
						isAdmin
							? statusFilters(["Effective", "Reversed", "Bounced"])
							: undefined
					}
				/>
			) : null}

			{tab === "disbursements" ? (
				<DataTable
					aria-label="Disbursements"
					columns={disbursementColumns}
					data-testid="tbl-trust-accounting-disbursements"
					dependencies={[disbursementSort]}
					empty={
						<EmptyState
							data-testid="trust-accounting-disbursements-empty"
							title={
								disbursementQuery.trim()
									? `No record matches "${disbursementQuery.trim()}".`
									: "No disbursements yet."
							}
						/>
					}
					fillHeight
					getRowId={(r) => r.id}
					onRowAction={(r) => openSnapshot(r.transfer.fkSnapshotID)}
					onSortChange={setDisbursementSort}
					rowActions={[
						{
							id: "open-voucher",
							label: "Open Voucher PDF",
							onAction: (r) => openSnapshot(r.transfer.fkSnapshotID),
							"data-testid": "trust-accounting-disbursements-btn-open-voucher",
						},
						{
							id: "open-fee-receipt",
							label: "Open Fee Receipt PDF",
							isHidden: (r) => r.transfer.Purpose !== "trust-fee-payment",
							onAction: (r) => openSnapshot(r.transfer.fkReceiptSnapshotID),
							"data-testid":
								"trust-accounting-disbursements-btn-open-fee-receipt",
						},
						{
							id: "notify",
							label: "Clients to Notify",
							isHidden: (r) => r.transfer.Purpose !== "trust-fee-payment",
							onAction: (r) => setNotifyId(r.id),
							"data-testid": "trust-accounting-disbursements-btn-notify",
						},
						{
							id: "void",
							label: "Void",
							danger: true,
							isHidden: (r) => !isAdmin || r.state !== "Outstanding",
							onAction: (r) => setVoidTransfer(r),
							"data-testid": "trust-accounting-disbursements-btn-void",
						},
						{
							id: "history",
							label: "History",
							isHidden: () => !isAdmin,
							onAction: (r) =>
								setHistory({
									title: `Disbursement History: Voucher ${r.voucherNumber}`,
									entity: "ClientTrustTransfer",
									id: r.id,
								}),
							"data-testid": "trust-accounting-disbursements-btn-history",
						},
					]}
					rowDataAttrs={(r) => ({
						"data-row": "trust-disbursement",
						"data-voucher-number": String(r.voucherNumber),
					})}
					rows={disbursements}
					search={{
						value: disbursementQuery,
						onChange: setDisbursementQuery,
						searchLabel: "Search",
						searchPlaceholder: "Voucher #, recipient or cheque #",
					}}
					sortDescriptor={disbursementSort}
					toolbarStart={statusFilters(["Outstanding", "Cleared", "Undone"])}
				/>
			) : null}

			{tab === "balances" ? (
				<>
					<DataTable
						aria-label="Balances"
						columns={balanceColumns}
						data-testid="tbl-trust-accounting-balances"
						dependencies={[balanceSort]}
						empty={
							<EmptyState
								data-testid="trust-accounting-balances-empty"
								title={
									balanceQuery.trim()
										? `No record matches "${balanceQuery.trim()}".`
										: shortfallsOnly
											? "No ticket is in shortfall."
											: "No ticket holds trust money yet."
								}
							/>
						}
						fillHeight
						getRowId={(r) => r.id}
						onRowAction={(r) =>
							router.push(
								`/cases/${r.caseId}?dialog=cases-ticket&ticket=${r.ticketId}`,
							)
						}
						onSortChange={setBalanceSort}
						rowActions={[
							{
								id: "trust-payment",
								label: "Trust Payment",
								onAction: (r) => receiptDialog.openWith({ ticket: r.ticketId }),
								"data-testid": "trust-accounting-balances-btn-trust-payment",
							},
							{
								id: "trust-disbursement",
								label: "Trust Disbursement",
								isHidden: () => !isAdmin,
								isDisabled: (r) => r.isShortfall,
								disabledReason: () =>
									"This ticket is in shortfall. Disbursements are blocked until it is covered.",
								onAction: (r) =>
									disbursementDialog.openWith({ ticket: r.ticketId }),
								"data-testid":
									"trust-accounting-balances-btn-trust-disbursement",
							},
							{
								id: "open-ticket",
								label: "Open Ticket",
								onAction: (r) =>
									router.push(
										`/cases/${r.caseId}?dialog=cases-ticket&ticket=${r.ticketId}`,
									),
								"data-testid": "trust-accounting-balances-btn-open-ticket",
							},
						]}
						rowDataAttrs={(r) => ({
							"data-row": "trust-balance",
							"data-pot": r.pot,
						})}
						rows={balances}
						search={{
							value: balanceQuery,
							onChange: setBalanceQuery,
							searchLabel: "Search",
							searchPlaceholder: "Offence # or client",
						}}
						sortDescriptor={balanceSort}
						toolbarStart={
							<div className="flex min-h-15 items-end">
								<Checkbox
									data-testid="input-trust-accounting-ledger-shortfalls-only"
									isSelected={shortfallsOnly}
									onChange={(on) =>
										setParam({ shortfalls: on ? "1" : undefined })
									}
								>
									Shortfalls only
								</Checkbox>
							</div>
						}
					/>
					{balances.some((r) => r.hasUnavailable) ? (
						<p
							className="text-caption text-fg-muted mt-3 shrink-0"
							data-testid="trust-accounting-balances-footnote"
						>
							* Includes funds in trust that are not available yet.
						</p>
					) : null}
				</>
			) : null}

			<TrustAccountingReceiptDialog onDone={closeReceipt} />
			<TrustAccountingDisbursementDialog
				balances={trustBalances}
				check={check}
				formatShortage={formatE08}
				onDone={closeDisbursement}
			/>
			<TrustAccountingAdjustDialog
				check={check}
				formatShortage={formatE08}
				onDone={adjustDialog.close}
			/>
			<TrustAccountingRefundDialog
				balances={trustBalances}
				check={check}
				formatShortage={formatE08}
				onDone={refundDialog.close}
			/>
			<TrustAccountingTransferDialog
				balances={trustBalances}
				check={check}
				formatShortage={formatE08}
				onDone={transferDialog.close}
			/>
			<TrustAccountingOpeningDialog onDone={openingDialog.close} />

			<ReasonDialog
				confirmLabel="Void Receipt"
				isOpen={voidReceipt !== null}
				message={voidReceipt ? receiptContext(voidReceipt) : undefined}
				notice={
					voidReceipt?.depositNumber !== undefined ? (
						<Banner
							data-testid="banner-trust-accounting-void-receipt-deposited"
							tone="warning"
						>
							{msg("MSG_TRU_W04")}
						</Banner>
					) : undefined
				}
				onConfirm={confirmVoidReceipt}
				onOpenChange={(open) => {
					if (!open) setVoidReceipt(null);
				}}
				slug="trust-accounting-void-receipt"
				title={`Void Receipt ${voidReceipt?.receiptNumber ?? ""}`}
				tone="danger"
			/>
			<ReasonDialog
				confirmLabel="Record NSF"
				isOpen={nsfReceipt !== null}
				message={nsfReceipt ? receiptContext(nsfReceipt) : undefined}
				notice={
					nsfReceipt && correctedTickets(nsfReceipt.id).length > 0 ? (
						<Banner
							data-testid="banner-trust-accounting-nsf-transferred"
							tone="warning"
						>
							{(MESSAGE_PARTS.MSG_TRU_W01 ?? [])[0]}{" "}
							{correctedTickets(nsfReceipt.id).join(", ")}
						</Banner>
					) : undefined
				}
				onConfirm={confirmNsf}
				onOpenChange={(open) => {
					if (!open) setNsfReceipt(null);
				}}
				slug="trust-accounting-nsf"
				title={`Record NSF: Receipt ${nsfReceipt?.receiptNumber ?? ""}`}
				tone="danger"
			/>
			<ReasonDialog
				confirmLabel="Undo NSF"
				isOpen={undoNsf !== null}
				message={undoNsf ? receiptContext(undoNsf) : undefined}
				onConfirm={confirmUndoNsf}
				onOpenChange={(open) => {
					if (!open) setUndoNsf(null);
				}}
				slug="trust-accounting-undo-nsf"
				title={`Undo NSF: Receipt ${undoNsf?.receiptNumber ?? ""}`}
			/>
			<ReasonDialog
				confirmLabel="Void Disbursement"
				isOpen={voidTransfer !== null}
				message={
					voidTransfer
						? `${voidTransfer.recipient} · ${formatMoney(voidTransfer.amount)} · ${voidTransfer.method}`
						: undefined
				}
				onConfirm={confirmVoidTransfer}
				onOpenChange={(open) => {
					if (!open) setVoidTransfer(null);
				}}
				slug="trust-accounting-void-disbursement"
				title={`Void Disbursement: Voucher ${voidTransfer?.voucherNumber ?? ""}`}
				tone="danger"
			/>
			<NotifyDialog
				onOpenChange={(open) => {
					if (open) return;
					setNotifyId(undefined);
					if (afterNotify) {
						router.push(afterNotify);
						setAfterNotify(undefined);
					}
				}}
				transfer={notifyTransfer}
			/>
			<HistoryDialog
				isOpen={Boolean(history)}
				onOpenChange={(open) => {
					if (!open) setHistory(undefined);
				}}
				rows={historyData}
				slug="trust-accounting-history"
				title={history?.title ?? "History"}
			/>
		</PageBody>
	);
}

/** Four figures above the tabs (v5, ADMIN only): tickets in shortfall first (REQ-TRU-12, CBR-17), then this month's
 *  receipts (Effective, opening balances left out, BR-TRU-09/10) and disbursement orders (not Undone, REQ-TRU-06),
 *  then trust liabilities of the trust accounts at today (BR-BNK-03, REQ-TRU-28; `trustLiabilities`). */
function TrustSummary({
	receipts,
	disbursements,
	entries,
	entryTickets,
}: {
	receipts: ReceiptRow[];
	disbursements: DisbursementRow[];
	entries: TrustEntry[];
	entryTickets: TrustEntryTicket[];
}) {
	const today = localDate();
	const month = today.slice(0, 7);
	const receiptsInMonth = receipts.filter(
		(r) =>
			r.state === "Effective" && !r.isOpening && r.date.slice(0, 7) === month,
	);
	const ordersInMonth = disbursements.filter(
		(d) => d.state !== "Undone" && d.date.slice(0, 7) === month,
	);
	const sum = (xs: { amount: number }[]) =>
		xs.reduce((s, x) => s + x.amount, 0);
	const liabilities = [
		...new Set(entries.map((e) => e.fkBankAccountID)),
	].reduce(
		(s, id) => s + trustLiabilities(entries, entryTickets, id, today),
		0,
	);
	return (
		<StatStrip
			aria-label="Trust totals"
			columns={3}
			data-testid="pnl-trust-accounting-ledger-summary"
		>
			<StatTile
				data-testid="pnl-trust-accounting-ledger-summary-receipts-month"
				hint={`${receiptsInMonth.length} this month`}
				href="/trust-accounting"
				icon={<ArrowDownToLine strokeWidth={1.75} />}
				label="Receipts"
				size="sm"
				tone="brand"
				value={formatMoney(sum(receiptsInMonth))}
			/>
			<StatTile
				data-testid="pnl-trust-accounting-ledger-summary-disbursements-month"
				hint={`${ordersInMonth.length} this month`}
				href="/trust-accounting?tab=disbursements"
				icon={<ArrowUpFromLine strokeWidth={1.75} />}
				label="Disbursed"
				size="sm"
				tone="neutral"
				value={formatMoney(sum(ordersInMonth))}
			/>
			<StatTile
				data-testid="pnl-trust-accounting-ledger-summary-liabilities"
				hint="Held in trust"
				href="/trust-accounting?tab=balances"
				icon={<Landmark strokeWidth={1.75} />}
				label="Liabilities"
				size="sm"
				tone="neutral"
				value={formatMoney(liabilities)}
			/>
		</StatStrip>
	);
}

function LedgerTabs({
	tab,
	counts,
	onChange,
}: {
	tab: LedgerTab;
	counts: Record<LedgerTab, number>;
	onChange: (id: string) => void;
}) {
	return (
		<StatusTabs
			aria-label="Ledger"
			data-testid="trust-accounting-ledger-tabs"
			items={[
				{ id: "receipts", label: "Receipts", count: counts.receipts },
				{
					id: "disbursements",
					label: "Disbursements",
					count: counts.disbursements,
				},
				{ id: "balances", label: "Balances", count: counts.balances },
			]}
			onSelectionChange={onChange}
			selectedKey={tab}
		/>
	);
}
