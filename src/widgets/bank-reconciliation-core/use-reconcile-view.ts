"use client";

import { useMemo } from "react";
import { logAudit } from "@/entities/audit-entry";
import { type BankAccount, useBankAccounts } from "@/entities/bank-account";
import {
	createBankAccountReconciled,
	useBankAccountReconcileds,
} from "@/entities/bank-account-reconciled";
import {
	updateBankTransaction,
	useBankTransactions,
} from "@/entities/bank-transaction";
import { useBankTransactionTypes } from "@/entities/bank-transaction-type";
import { useBankTypes } from "@/entities/bank-type";
import { useClients } from "@/entities/client";
import {
	updateClientTrustTransaction,
	useClientTrustTransactions,
} from "@/entities/client-trust-transaction";
import { useClientTrustTransactionStatuses } from "@/entities/client-trust-transaction-status";
import { useClientTrustTransactionTickets } from "@/entities/client-trust-transaction-tickets";
import {
	updateClientTrustTransfer,
	useClientTrustTransfers,
} from "@/entities/client-trust-transfer";
import { useClientTrustTransferTypes } from "@/entities/client-trust-transfer-type";
import { updateDepositTrust, useDepositTrusts } from "@/entities/deposit-trust";
import { usePaymentTypes } from "@/entities/payment-type";
import { useProgramSettings } from "@/entities/program-settings";
import { allSnapShots, createSnapShot } from "@/entities/snap-shot";
import { useUsers } from "@/entities/user";
import { formatMoney, localDate } from "@/shared/lib/format";
import { MESSAGE_PARTS, MESSAGE_VARIANTS, msg } from "@/shared/lib/messages";
import {
	addMonths,
	computeReconcile,
	formatMonth,
	isMonthEnded,
	monthEnd,
	monthKey,
	monthStart,
	nextMonthToReconcile,
	type ReconcileResult,
} from "@/shared/lib/reconcile";
import { useSession } from "@/shared/lib/session";
import {
	entryCode,
	receiptState,
	reconcileDepositInputs,
	transferReversedOn,
	trustBalances,
	trustLiabilities,
} from "@/shared/lib/trust-balance";
import { toast } from "@/shared/ui";

/** Accounts the module works on: trust accounts, active, not deleted. */
export function useTrustAccounts(): BankAccount[] {
	const accounts = useBankAccounts();
	const types = useBankTypes();
	return useMemo(() => {
		const trust = new Set(
			types.filter((t) => t.SystemCode === "trust").map((t) => t.id),
		);
		return accounts.filter(
			(a) => trust.has(a.fkBankTypeID) && a.ynIsActive && !a.ynDeleted,
		);
	}, [accounts, types]);
}

export type MonthState = "no-cutoff" | "closed" | "invalid" | "open";

export interface ChequeRow {
	id: string;
	kind: "transfer" | "opening";
	voucher: string;
	date: string;
	payee: string;
	amount: number;
	cleared: boolean;
}

export interface DepositRow {
	id: string;
	kind: "deposit" | "opening" | "unfiled";
	number: string;
	date: string;
	description: string;
	amount: number;
	status: "Outstanding" | "Reconciled" | "Not deposited";
}

export interface ErrorRow {
	id: string;
	date: string;
	notes: string;
	amount: number;
	enteredBy: string;
}

export type CloseOutcome =
	| { ok: true; nextMonth: string }
	| { ok: false; code: string; message: string; field?: "balance" };

const day = (s: string) => s.slice(0, 10);

/** Everything the month page shows for one (account, month): the state of the month, the six numbers
 *  (`computeReconcile`), the three tables, and the writes (mark cleared, close the month). */
export function useReconcileView(accountId: string, month: string) {
	const today = localDate();
	const session = useSession();
	const accounts = useBankAccounts();
	const closed = useBankAccountReconcileds();
	const transfers = useClientTrustTransfers();
	const transferTypes = useClientTrustTransferTypes();
	const deposits = useDepositTrusts();
	const entries = useClientTrustTransactions();
	const entryTickets = useClientTrustTransactionTickets();
	const statuses = useClientTrustTransactionStatuses();
	const paymentTypes = usePaymentTypes();
	const [settings] = useProgramSettings();
	const bankTxs = useBankTransactions();
	const txTypes = useBankTransactionTypes();
	const clients = useClients();
	const users = useUsers();

	const account = accounts.find((a) => a.id === accountId);
	const hasCutoff = Boolean(account?.DateTimeStamp);
	const closedList = useMemo(
		() => closed.filter((c) => c.fkBankAccountID === accountId),
		[closed, accountId],
	);
	const closedRecord = closedList.find(
		(c) => monthKey(c.DateReconciledFrom) === month,
	);
	const next = account ? nextMonthToReconcile(account, closed) : undefined;
	const canReconcile = Boolean(
		next && month === next && isMonthEnded(month, today),
	);
	const state: MonthState = !hasCutoff
		? "no-cutoff"
		: closedRecord
			? "closed"
			: canReconcile
				? "open"
				: "invalid";
	/** MSG_BNK_W01: the oldest month still to reconcile, when it has ended. */
	const warnMonth =
		hasCutoff && next && isMonthEnded(next, today) ? next : undefined;
	/** MSG_BNK_E02 variant 1: the account has a closed month; variant 2: it has none. */
	const e02 = (() => {
		const variants = MESSAGE_VARIANTS.MSG_BNK_E02 ?? [];
		const text = variants[closedList.length > 0 ? 0 : 1] ?? msg("MSG_BNK_E02");
		// Variant 1 names the last reconciled month, variant 2 the month holding the cut-off date.
		const lastClosed = [...closedList]
			.sort((a, b) => a.DateReconciledTo.localeCompare(b.DateReconciledTo))
			.at(-1);
		const named = lastClosed
			? monthKey(lastClosed.DateReconciledTo)
			: account?.DateTimeStamp
				? monthKey(account.DateTimeStamp)
				: "";
		return text.replace("{thang}", named ? formatMonth(named) : "");
	})();

	const view = useMemo(() => {
		if (!account || !hasCutoff || !month) return undefined;
		const end = monthEnd(month);
		const typeName = (id: string) =>
			txTypes.find((t) => t.id === id)?.BankTransactionType ?? "Adjustment";
		const txs = bankTxs.map((t) => ({
			...t,
			type: typeName(t.fkBankTransactionTypeID) as
				| "Adjustment"
				| "Opening outstanding cheque"
				| "Opening outstanding deposit",
		}));
		const inputs = reconcileDepositInputs({
			entries,
			entryTickets,
			statuses,
			deposits,
			accountId,
			asAt: end,
		});
		const trs = transfers.map((t) => ({
			...t,
			method:
				transferTypes.find((x) => x.id === t.fkClientTrustTransferTypeID)
					?.SystemCode ?? "trust-cheque",
			reversedOn: transferReversedOn(t, entries, statuses),
		}));
		const live = (balance: number | undefined): ReconcileResult =>
			computeReconcile({
				accountId,
				month,
				balanceOnStatement: balance,
				transfers: trs,
				...inputs,
				txs,
				trustLiabilities: trustLiabilities(
					entries,
					entryTickets,
					accountId,
					end,
				),
			});
		return { live, trs, txs, inputs, end };
	}, [
		account,
		hasCutoff,
		month,
		accountId,
		txTypes,
		bankTxs,
		entries,
		entryTickets,
		statuses,
		deposits,
		transfers,
		transferTypes,
	]);

	const tables = useMemo(() => {
		if (!view) {
			return {
				cheques: [] as ChequeRow[],
				deposits: [] as DepositRow[],
				errors: [] as ErrorRow[],
			};
		}
		const from = monthStart(month);
		const to = view.end;
		const open = (c?: string) => !c || day(c) > to;
		const inMonth = (c?: string) => Boolean(c) && day(c ?? "") >= from;

		const cheques: ChequeRow[] = [
			...view.trs
				.filter(
					(t) =>
						t.fkTrustBankAccountID === accountId &&
						t.method !== "trust-internal" &&
						day(t.Date) <= to &&
						!(t.reversedOn && day(t.reversedOn) <= to) &&
						(open(t.DateCleared) || inMonth(t.DateCleared)),
				)
				.map<ChequeRow>((t) => ({
					id: t.id,
					kind: "transfer",
					voucher: String(t.VoucherNumber),
					date: t.Date,
					payee: t.ChequeNumber
						? `${t.RecipientName} (Cheque #${t.ChequeNumber})`
						: t.RecipientName,
					amount: t.TotalAmount,
					cleared: !open(t.DateCleared),
				})),
			...view.txs
				.filter(
					(t) =>
						t.fkBankAccountID === accountId &&
						!t.ynDeleted &&
						t.type === "Opening outstanding cheque" &&
						(open(t.DateCleared) || inMonth(t.DateCleared)),
				)
				.map<ChequeRow>((t) => ({
					id: t.id,
					kind: "opening",
					voucher: "Opening",
					date: t.Date,
					payee: t.ChequeNumber
						? `${t.Notes ?? "Opening cheque"} (Cheque #${t.ChequeNumber})`
						: (t.Notes ?? "Opening cheque"),
					amount: t.DebitAmount,
					cleared: !open(t.DateCleared),
				})),
		].sort((a, b) => a.date.localeCompare(b.date));

		const depositRows: DepositRow[] = [
			...view.inputs.deposits
				.filter((d) => d.amount > 0)
				.flatMap<DepositRow>((d) => {
					const rec = deposits.find((x) => x.id === d.id);
					if (!rec) return [];
					const outstanding = open(d.ReconciledDate);
					if (!outstanding && !inMonth(d.ReconciledDate)) return [];
					return [
						{
							id: d.id,
							kind: "deposit",
							number: String(rec.DepositNumber),
							date: rec.Date,
							description:
								rec.DepositKind === "trust-cash-cheque"
									? "Cash/Cheque deposit"
									: rec.DepositKind === "trust-card-debit"
										? "Card/Debit deposit"
										: "E-transfer deposit",
							amount: d.amount,
							status: outstanding ? "Outstanding" : "Reconciled",
						},
					];
				}),
			...view.txs
				.filter(
					(t) =>
						t.fkBankAccountID === accountId &&
						!t.ynDeleted &&
						t.type === "Opening outstanding deposit" &&
						(open(t.DateCleared) || inMonth(t.DateCleared)),
				)
				.map<DepositRow>((t) => ({
					id: t.id,
					kind: "opening",
					number: "Opening",
					date: t.Date,
					description: "Opening deposit",
					amount: t.CreditAmount,
					status: open(t.DateCleared) ? "Outstanding" : "Reconciled",
				})),
			...view.inputs.unfiledReceipts
				.filter((r) => r.amount > 0 && day(r.TimeStamp) <= to)
				.map<DepositRow>((r) => {
					const e = entries.find((x) => x.id === r.id);
					const c = clients.find((x) => x.id === e?.fkClientID);
					const name = c
						? c.FirstName
							? `${c.Lastname}, ${c.FirstName}`
							: c.Lastname
						: "";
					return {
						id: r.id,
						kind: "unfiled",
						number: e?.ReceiptNumber ? `R${e.ReceiptNumber}` : "Receipt",
						date: r.TimeStamp,
						description: name ? `Trust receipt, ${name}` : "Trust receipt",
						amount: r.amount,
						status: "Not deposited",
					};
				}),
		].sort((a, b) => a.date.localeCompare(b.date));

		const errors: ErrorRow[] = view.txs
			.filter(
				(t) =>
					t.fkBankAccountID === accountId &&
					!t.ynDeleted &&
					t.type === "Adjustment" &&
					day(t.Date) >= from &&
					day(t.Date) <= to,
			)
			.map((t) => ({
				id: t.id,
				date: t.Date,
				notes: t.Notes ?? "",
				amount: t.CreditAmount - t.DebitAmount,
				enteredBy: users.find((u) => u.id === t.fkUserID)?.FullName ?? "",
			}))
			.sort((a, b) => a.date.localeCompare(b.date));
		return { cheques, deposits: depositRows, errors };
	}, [view, month, accountId, deposits, entries, clients, users]);

	/** Six numbers: the stored ones for a closed month, otherwise computed from the balance typed. */
	const compute = (
		balance: number | undefined,
	): ReconcileResult | undefined => {
		if (!view) return undefined;
		if (closedRecord) {
			const diff =
				Math.round(
					(closedRecord.ReconciledBalance - closedRecord.TrustLiabilities) *
						100,
				) / 100;
			return {
				...closedRecord,
				Difference: diff,
				isBalanced: Math.abs(diff) < 0.005,
			};
		}
		return view.live(balance);
	};

	// ── Writes ────────────────────────────────────────────────────────────────────────────────────

	const userId = session?.id ?? "";

	const markCheque = (row: ChequeRow, on: boolean) => {
		if (state !== "open" || !view) {
			toast.error("This month cannot take new changes.");
			return;
		}
		const patch = { DateCleared: on ? view.end : undefined };
		if (row.kind === "transfer") updateClientTrustTransfer(row.id, patch);
		else updateBankTransaction(row.id, patch);
		toast.success(on ? "Marked as cleared" : "Mark removed");
	};

	const markDeposit = (row: DepositRow, on: boolean) => {
		if (state !== "open" || !view || row.kind === "unfiled") {
			toast.error("This month cannot take new changes.");
			return;
		}
		if (row.kind === "opening") {
			updateBankTransaction(row.id, {
				DateCleared: on ? view.end : undefined,
			});
			toast.success(on ? "Marked as cleared" : "Mark removed");
			return;
		}
		const onSlip = entries.filter(
			(e) =>
				e.fkDepositID === row.id &&
				entryCode(e, statuses) === "trust-receipt" &&
				receiptState(e, entries, statuses) === "Effective",
		);
		if (on && onSlip.length === 0) {
			toast.error(msg("MSG_GLOBAL_E22"));
			return;
		}
		const changing = onSlip.filter((e) =>
			on ? !e.ynCleared : e.ynClearedByDeposit,
		);
		if (!on && changing.length > 0) {
			// CBR-16: putting the cheques back to "waiting" must not make an available balance negative.
			const base = {
				statuses,
				paymentTypes,
				deposits,
				daysChequeClears: settings?.DaysChequeClears ?? 0,
				today,
				entryTickets,
			};
			const ids = new Set(changing.map((e) => e.id));
			const before = trustBalances({ ...base, entries });
			const after = trustBalances({
				...base,
				entries: entries.map((e) =>
					ids.has(e.id) ? { ...e, ynCleared: false } : e,
				),
			});
			const lines = entryTickets.filter((l) =>
				ids.has(l.fkClientTrustTransactionID),
			);
			for (const l of lines) {
				const b = before.get(l.fkTicketID)?.available ?? 0;
				const a = after.get(l.fkTicketID)?.available ?? 0;
				if (a < 0 && a < b) {
					const p = MESSAGE_PARTS.MSG_GLOBAL_E08 ?? [];
					const short = Math.round(-a * 100) / 100;
					toast.error(
						`${p[0]} ${formatMoney(b)}${p[2]} ${formatMoney(Math.round((b - a) * 100) / 100)}${p[4]} ${formatMoney(short)}${p[6]}`,
					);
					return;
				}
			}
		}
		updateDepositTrust(row.id, { ReconciledDate: on ? view.end : undefined });
		for (const e of changing)
			updateClientTrustTransaction(
				e.id,
				on
					? { ynCleared: true, ynClearedByDeposit: true }
					: { ynCleared: false, ynClearedByDeposit: false },
			);
		toast.success(on ? "Marked as cleared" : "Mark removed");
	};

	/** Close the month (REQ-BNK-06); checks stop at the first failure. */
	const closeMonth = (balance: number | undefined): CloseOutcome => {
		const fail = (
			code: "MSG_BNK_E11" | "MSG_BNK_E10" | "MSG_BNK_E03",
		): CloseOutcome => ({
			ok: false,
			code,
			message: msg(code),
			field: code === "MSG_BNK_E11" ? "balance" : undefined,
		});
		if (balance === undefined || Number.isNaN(balance))
			return fail("MSG_BNK_E11");
		if (closedRecord) return fail("MSG_BNK_E10");
		if (!canReconcile && hasCutoff)
			return { ok: false, code: "MSG_BNK_E02", message: e02 };
		if (!hasCutoff || !view || !account) return fail("MSG_BNK_E03");
		const r = view.live(balance);
		if (!r.isBalanced)
			return {
				ok: false,
				code: "MSG_BNK_E01",
				message: msg("MSG_BNK_E01", {
					so_chenh: formatMoney(r.Difference ?? 0),
				}),
			};
		const now = new Date();
		const hhmm = `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
		const base = Math.max(0, ...allSnapShots().map((s) => s.FileName));
		const stamp = {
			DateCreated: localDate(now),
			TimeCreated: hhmm,
			ynIsPDF: true,
			ynArchived: false,
			fkUserID: userId,
			ynDeleted: false,
		};
		const monthly = createSnapShot({
			FileName: base + 1,
			FileNameFull: `bank-reconciliation-${month}.pdf`,
			ReportName: "Bank Reconciliation Report",
			ReportCode: "bank-reconcile-monthly",
			...stamp,
		});
		const outstanding = createSnapShot({
			FileName: base + 2,
			FileNameFull: `bank-outstanding-${month}.pdf`,
			ReportName: "Outstanding Items Report",
			ReportCode: "bank-reconcile-outstanding",
			...stamp,
		});
		const saved = createBankAccountReconciled({
			fkBankAccountID: accountId,
			DateReconciledFrom: r.DateReconciledFrom,
			DateReconciledTo: r.DateReconciledTo,
			BalanceOnStatement: balance,
			OutstandingCheques: r.OutstandingCheques,
			OutstandingDeposits: r.OutstandingDeposits,
			BankErrors: r.BankErrors,
			ReconciledBalance: r.ReconciledBalance ?? 0,
			TrustLiabilities: r.TrustLiabilities,
			fkSnapshotReconcileID: monthly.id,
			fkSnapshotOutstandingID: outstanding.id,
		});
		logAudit({
			entity: "BankAccountReconciled",
			recordId: saved.id,
			action: "Created",
			userId,
		});
		toast.success(`${formatMonth(month)} reconciled`);
		return { ok: true, nextMonth: addMonths(month, 1) };
	};

	return {
		account,
		state,
		hasCutoff,
		closedRecord,
		closedList,
		next,
		/** The selected month is the next one to reconcile but has not ended yet (nothing to do until it does). */
		waiting: Boolean(
			hasCutoff &&
				!closedRecord &&
				next &&
				month === next &&
				!isMonthEnded(month, today),
		),
		/** Latest reconciled month, "YYYY-MM". */
		lastClosedMonth: [...closedList]
			.sort((a, b) => a.DateReconciledTo.localeCompare(b.DateReconciledTo))
			.map((c) => monthKey(c.DateReconciledTo))
			.at(-1),
		warnMonth,
		e02,
		compute,
		tables,
		markCheque,
		markDeposit,
		closeMonth,
	};
}

export type ReconcileView = ReturnType<typeof useReconcileView>;
