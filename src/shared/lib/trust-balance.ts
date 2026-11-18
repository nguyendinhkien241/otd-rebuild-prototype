/**
 * Trust money by ticket: book and available balance, receipt and disbursement state, liabilities of an account.
 * Pure functions (demo of the trust rules, not real logic).
 *
 * The ONLY place these numbers are computed (DESIGN.md §5 "Tiền"); API and examples: plan/_shared.md.
 * Input types are structural with the field names of data.md, so entity records pass in as they are.
 * Do not import `@/entities` here.
 *
 * Sources: CBR-15, CBR-17, BR-TRU-04, BR-TRU-09, BR-TRU-10, BR-TRU-11, BR-TRU-13, BR-TRU-14, BR-TRU-18, REQ-TRU-12,
 * REQ-TRU-15, REQ-TRU-28, BR-BNK-03, BR-BNK-08, D-GLOBAL-46.
 */
import type { ReconDeposit, ReconUnfiledReceipt } from "./reconcile";

// ── Input types (structural; pass entity records) ─────────────────────────────────────────────────

/** A trust entry: ClientTrustTransaction. */
export interface TrustEntry {
	id: string;
	fkClientID: string;
	fkClientTrustTransactionStatusID: string;
	fkBankAccountID: string;
	/** Book date "YYYY-MM-DD". */
	TimeStamp: string;
	Credit: number;
	Debit: number;
	fkDepositID?: string;
	fkPaymentTypeID?: string;
	fkClientTrustTransferID?: string;
	ynCleared: boolean;
	fkReversedEntryID?: string;
}

/** One ticket line of an entry: ClientTrustTransactionTickets. */
export interface TrustEntryTicket {
	fkClientTrustTransactionID: string;
	fkTicketID: string;
	Amount: number;
}

/** ClientTrustTransactionStatus (type of entry). */
export interface TrustStatus {
	id: string;
	SystemCode: string;
}

/** PaymentType (only cheques wait DaysChequeClears). */
export interface TrustPaymentType {
	id: string;
	SystemCode?: string;
}

/** DepositTrust (the hold of a cheque starts at the latest of Date, DateRecorded and the receipt's TimeStamp). */
export interface TrustDeposit {
	id: string;
	Date: string;
	DateRecorded: string;
}

/** ClientTrustTransfer (a disbursement). */
export interface TrustTransfer {
	id: string;
	DateCleared?: string;
}

export type TrustEntryCode =
	| "trust-receipt"
	| "trust-payout"
	| "trust-transfer-in"
	| "trust-reversal"
	| "trust-nsf"
	| "trust-nsf-reversal"
	| "trust-adjustment"
	| "trust-opening";

export type ReceiptState = "Effective" | "Reversed" | "Bounced";
export type TransferState = "Outstanding" | "Cleared" | "Undone";

/** Balances of one ticket. */
export interface TicketTrust {
	/** Book balance: Σ credits − Σ debits of the ticket (BR-TRU-04). < 0 is a shortfall (CBR-17). */
	book: number;
	/** Available balance: book − receipts not deposited or cheques still on hold (CBR-15). Shown on Case and ticket. */
	available: number;
	/** Part of the book is not available yet: show "*" (BR-BIL-16). */
	hasUnavailable: boolean;
}

function cents(x: number): number {
	return Math.round(x * 100) / 100 || 0;
}
const day = (s: string) => s.slice(0, 10);

function addDays(date: string, n: number): string {
	const d = new Date(`${day(date)}T00:00:00Z`);
	d.setUTCDate(d.getUTCDate() + n);
	return d.toISOString().slice(0, 10);
}

// ── Entry and receipt ─────────────────────────────────────────────────────────────────────────────

/** SystemCode of the entry's type (`trust-receipt`, `trust-payout`…). */
export function entryCode(
	entry: TrustEntry,
	statuses: readonly TrustStatus[],
): TrustEntryCode | undefined {
	return statuses.find((s) => s.id === entry.fkClientTrustTransactionStatusID)
		?.SystemCode as TrustEntryCode | undefined;
}

function entriesPointingTo(
	id: string,
	code: TrustEntryCode,
	entries: readonly TrustEntry[],
	statuses: readonly TrustStatus[],
): TrustEntry[] {
	return entries.filter(
		(e) => e.fkReversedEntryID === id && entryCode(e, statuses) === code,
	);
}

/** State of a `trust-receipt` (BR-TRU-10): Reversed when a `trust-reversal` points to it; Bounced when a `trust-nsf`
 *  points to it and no `trust-nsf-reversal` points to that NSF entry; else Effective. A `trust-opening` is Effective or
 *  Reversed. Any other entry type returns Effective. The ONLY definition: features and widgets import it from here. */
export function receiptState(
	receipt: TrustEntry,
	entries: readonly TrustEntry[],
	statuses: readonly TrustStatus[],
): ReceiptState {
	if (entriesPointingTo(receipt.id, "trust-reversal", entries, statuses).length)
		return "Reversed";
	const bounced = entriesPointingTo(
		receipt.id,
		"trust-nsf",
		entries,
		statuses,
	).some(
		(nsf) =>
			entriesPointingTo(nsf.id, "trust-nsf-reversal", entries, statuses)
				.length === 0,
	);
	return bounced ? "Bounced" : "Effective";
}

/** Effective amount of a receipt (BR-TRU-10, BR-TRU-11): its ticket lines + Credit − Debit of the `trust-adjustment`
 *  entries pointing to it, per ticket. Returns `{ total, byTicket: Map<ticketId, amount> }`. Reversal and NSF use it. */
export function effectiveAmounts(
	receipt: TrustEntry,
	entries: readonly TrustEntry[],
	entryTickets: readonly TrustEntryTicket[],
	statuses: readonly TrustStatus[],
): { total: number; byTicket: Map<string, number> } {
	const byTicket = new Map<string, number>();
	const add = (entryId: string, sign: number) => {
		for (const l of entryTickets)
			if (l.fkClientTrustTransactionID === entryId)
				byTicket.set(
					l.fkTicketID,
					cents((byTicket.get(l.fkTicketID) ?? 0) + sign * l.Amount),
				);
	};
	add(receipt.id, 1);
	for (const adj of entriesPointingTo(
		receipt.id,
		"trust-adjustment",
		entries,
		statuses,
	))
		add(adj.id, adj.Credit > 0 ? 1 : -1);
	const total = cents([...byTicket.values()].reduce((s, v) => s + v, 0));
	return { total, byTicket };
}

// ── Balances ──────────────────────────────────────────────────────────────────────────────────────

export interface TrustBalancesInput {
	/** Every ClientTrustTransaction (all clients, all accounts). */
	entries: readonly TrustEntry[];
	entryTickets: readonly TrustEntryTicket[];
	statuses: readonly TrustStatus[];
	paymentTypes: readonly TrustPaymentType[];
	deposits: readonly TrustDeposit[];
	/** ProgramSettings.DaysChequeClears (current value, BR-TRU-04). */
	daysChequeClears: number;
	/** "YYYY-MM-DD". */
	today: string;
	/** Only entries with TimeStamp ≤ asAt; the cheque hold is then judged at asAt. Default: no limit, judged today. */
	asAt?: string;
}

/** Book and available balance per ticket (REQ-TRU-15, BR-TRU-04, CBR-15): `Map<ticketId, TicketTrust>`.
 *  Only tickets with trust entries are in the map (others: 0). Shortfall = `book < 0` (see shortfallTickets). */
export function trustBalances(
	input: TrustBalancesInput,
): Map<string, TicketTrust> {
	const { entries, entryTickets, statuses, paymentTypes, deposits } = input;
	const ref = input.asAt ?? input.today;
	const inRange = input.asAt
		? entries.filter((e) => day(e.TimeStamp) <= day(input.asAt ?? ""))
		: entries;
	const book = new Map<string, number>();
	const pending = new Map<string, number>();
	const add = (m: Map<string, number>, t: string, v: number) =>
		m.set(t, cents((m.get(t) ?? 0) + v));
	const linesOf = new Map<string, TrustEntryTicket[]>();
	for (const l of entryTickets) {
		const list = linesOf.get(l.fkClientTrustTransactionID) ?? [];
		list.push(l);
		linesOf.set(l.fkClientTrustTransactionID, list);
	}

	for (const e of inRange) {
		const sign = e.Credit > 0 ? 1 : e.Debit > 0 ? -1 : 0;
		for (const l of linesOf.get(e.id) ?? [])
			add(book, l.fkTicketID, sign * l.Amount);
	}

	for (const r of inRange) {
		if (entryCode(r, statuses) !== "trust-receipt") continue;
		if (receiptState(r, inRange, statuses) !== "Effective") continue;
		let onHold = !r.fkDepositID;
		if (!onHold) {
			const cheque =
				paymentTypes.find((p) => p.id === r.fkPaymentTypeID)?.SystemCode ===
				"cheque";
			const dep = deposits.find((d) => d.id === r.fkDepositID);
			if (cheque && !r.ynCleared && dep) {
				const start = [day(dep.Date), day(dep.DateRecorded), day(r.TimeStamp)]
					.sort()
					.at(-1) as string;
				onHold = ref < addDays(start, input.daysChequeClears);
			}
		}
		if (!onHold) continue;
		const eff = effectiveAmounts(r, inRange, entryTickets, statuses);
		for (const [t, v] of eff.byTicket) add(pending, t, v);
	}

	const out = new Map<string, TicketTrust>();
	for (const [t, b] of book) {
		const p = pending.get(t) ?? 0;
		out.set(t, { book: b, available: cents(b - p), hasUnavailable: p > 0 });
	}
	return out;
}

/** Tickets in shortfall: book balance < 0 (REQ-TRU-12, CBR-17), sorted. Available < 0 with book ≥ 0 is not one. */
export function shortfallTickets(
	balances: ReadonlyMap<string, TicketTrust>,
): string[] {
	return [...balances]
		.filter(([, b]) => b.book < 0)
		.map(([t]) => t)
		.sort();
}

/** Trust liabilities of an account at a date (BR-BNK-03, REQ-TRU-28): Σ signed ticket lines (as `book`) of the entries
 *  of `accountId` with TimeStamp ≤ asAt, negative balances included. */
export function trustLiabilities(
	entries: readonly TrustEntry[],
	entryTickets: readonly TrustEntryTicket[],
	accountId: string,
	asAt: string,
): number {
	const sign = new Map<string, number>();
	for (const e of entries)
		if (e.fkBankAccountID === accountId && day(e.TimeStamp) <= day(asAt))
			sign.set(e.id, e.Credit > 0 ? 1 : e.Debit > 0 ? -1 : 0);
	return cents(
		entryTickets.reduce(
			(s, l) => s + (sign.get(l.fkClientTrustTransactionID) ?? 0) * l.Amount,
			0,
		),
	);
}

export interface ReconcileDepositInputsInput {
	/** Every ClientTrustTransaction (all dates: the function cuts at `asAt`). */
	entries: readonly TrustEntry[];
	entryTickets: readonly TrustEntryTicket[];
	statuses: readonly TrustStatus[];
	/** Every DepositTrust. */
	deposits: readonly {
		id: string;
		fkBankAccountID: string;
		ReconciledDate?: string;
	}[];
	accountId: string;
	/** Month end being reconciled: `monthEnd(month)` of reconcile.ts. */
	asAt: string;
}

/** `deposits` and `unfiledReceipts` of computeReconcile for one account and month end (BR-BNK-08): every
 *  `trust-receipt` of the account with TimeStamp ≤ asAt that is Effective AT asAt (a reversal or NSF dated later
 *  still counts; one dated ≤ asAt removes it), at its amount at asAt (original + adjustments dated ≤ asAt). Receipts
 *  on a slip are summed per slip (whatever the slip's date; computeReconcile keeps slips not reconciled by asAt);
 *  receipts on no slip are listed one by one. `trust-opening` and internal credits are never outstanding. */
export function reconcileDepositInputs(input: ReconcileDepositInputsInput): {
	deposits: ReconDeposit[];
	unfiledReceipts: ReconUnfiledReceipt[];
} {
	const { entryTickets, statuses, accountId } = input;
	const atEnd = input.entries.filter(
		(e) => day(e.TimeStamp) <= day(input.asAt),
	);
	const receipts = atEnd
		.filter(
			(r) =>
				r.fkBankAccountID === accountId &&
				entryCode(r, statuses) === "trust-receipt" &&
				receiptState(r, atEnd, statuses) === "Effective",
		)
		.map((r) => ({
			entry: r,
			amount: effectiveAmounts(r, atEnd, entryTickets, statuses).total,
		}));
	const deposits = input.deposits
		.filter((d) => d.fkBankAccountID === accountId)
		.map((d) => ({
			id: d.id,
			fkBankAccountID: d.fkBankAccountID,
			ReconciledDate: d.ReconciledDate,
			amount: cents(
				receipts
					.filter((r) => r.entry.fkDepositID === d.id)
					.reduce((s, r) => s + r.amount, 0),
			),
		}));
	const unfiledReceipts = receipts
		.filter((r) => !r.entry.fkDepositID)
		.map((r) => ({
			id: r.entry.id,
			fkBankAccountID: r.entry.fkBankAccountID,
			TimeStamp: r.entry.TimeStamp,
			amount: r.amount,
		}));
	return { deposits, unfiledReceipts };
}

// ── Disbursements ─────────────────────────────────────────────────────────────────────────────────

/** Date of the reversal of a disbursement (BR-TRU-18): TimeStamp of the `trust-reversal` of its `trust-payout`
 *  entry; `undefined` when not reversed. Bank reconciliation reads it as `reversedOn` (BR-BNK-07). */
export function transferReversedOn(
	transfer: TrustTransfer,
	entries: readonly TrustEntry[],
	statuses: readonly TrustStatus[],
): string | undefined {
	const payouts = entries.filter(
		(e) =>
			e.fkClientTrustTransferID === transfer.id &&
			entryCode(e, statuses) === "trust-payout",
	);
	const dates = payouts
		.flatMap((p) =>
			entriesPointingTo(p.id, "trust-reversal", entries, statuses),
		)
		.map((r) => day(r.TimeStamp))
		.sort();
	return dates[0];
}

/** State of a disbursement: Undone when its payout was reversed (BR-TRU-18); Cleared when DateCleared; else Outstanding. */
export function transferState(
	transfer: TrustTransfer,
	entries: readonly TrustEntry[],
	statuses: readonly TrustStatus[],
): TransferState {
	if (transferReversedOn(transfer, entries, statuses)) return "Undone";
	return transfer.DateCleared ? "Cleared" : "Outstanding";
}
