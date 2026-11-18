/**
 * Monthly bank reconciliation of trust accounts: months, cut-off, last reconciled date, the six numbers.
 * Pure functions (demo of the reconciliation rules, not real logic).
 *
 * The ONLY place these numbers are computed (DESIGN.md §5 "Tiền"); API and examples: plan/_shared.md.
 * Do not import `@/entities` here. Months are "YYYY-MM", dates "YYYY-MM-DD".
 *
 * Sources: BR-BNK-01, 02, 03, 04, 05, 07, 08, 09, 15, 19; REQ-BNK-06, REQ-BNK-09; CBR-09.
 */

// ── Input types ───────────────────────────────────────────────────────────────────────────────────

/** BankAccount: `DateTimeStamp` is the go-live cut-off date. */
export interface ReconAccount {
	id: string;
	DateTimeStamp?: string;
	ynIsActive?: boolean;
	ynDeleted?: boolean;
}

/** BankAccountReconciled (a closed month). */
export interface ReconClosed {
	fkBankAccountID: string;
	DateReconciledFrom: string;
	DateReconciledTo: string;
}

/** A trust disbursement (ClientTrustTransfer) with two values the caller joins:
 *  `method` = ClientTrustTransferType.SystemCode; `reversedOn` = transferReversedOn(...) of trust-balance.ts. */
export interface ReconTransfer {
	id: string;
	fkTrustBankAccountID: string;
	Date: string;
	DateCleared?: string;
	TotalAmount: number;
	method:
		| "trust-cheque"
		| "trust-wire"
		| "trust-internet-transfer"
		| "trust-internal";
	reversedOn?: string;
}

/** A trust deposit slip (DepositTrust) with `amount` AS AT THE MONTH END (BR-BNK-08): Σ of its `trust-receipt`
 *  entries with TimeStamp ≤ month end that are Effective at the month end, each at its amount at the month end
 *  (original + adjustments dated ≤ month end). The slip's own Date is not read: the receipt's TimeStamp decides.
 *  Build with `reconcileDepositInputs(...)` of trust-balance.ts for the month being computed. */
export interface ReconDeposit {
	id: string;
	fkBankAccountID: string;
	ReconciledDate?: string;
	amount: number;
}

/** A `trust-receipt` on no deposit slip, Effective at the month end, with its amount at the month end (BR-BNK-08).
 *  Built by `reconcileDepositInputs(...)` of trust-balance.ts with `deposits`. */
export interface ReconUnfiledReceipt {
	id: string;
	fkBankAccountID: string;
	TimeStamp: string;
	amount: number;
}

/** BankTransaction with `type` = BankTransactionType.BankTransactionType of its fkBankTransactionTypeID. */
export interface ReconTx {
	id: string;
	fkBankAccountID: string;
	type:
		| "Adjustment"
		| "Opening outstanding cheque"
		| "Opening outstanding deposit";
	Date: string;
	DebitAmount: number;
	CreditAmount: number;
	DateCleared?: string;
	ynDeleted: boolean;
}

function cents(x: number): number {
	return Math.round(x * 100) / 100 || 0;
}
const day = (s: string) => s.slice(0, 10);

const MONTH_NAMES = [
	"January",
	"February",
	"March",
	"April",
	"May",
	"June",
	"July",
	"August",
	"September",
	"October",
	"November",
	"December",
];

// ── Months ────────────────────────────────────────────────────────────────────────────────────────

/** "2026-10-14" → "2026-10". */
export function monthKey(date: string): string {
	return date.slice(0, 7);
}

/** "2026-10" → "2026-10-01" (DateReconciledFrom, BR-BNK-04). */
export function monthStart(month: string): string {
	return `${month}-01`;
}

/** "2026-10" → "2026-10-31" (DateReconciledTo, BR-BNK-04). */
export function monthEnd(month: string): string {
	const [y = 0, m = 1] = month.split("-").map(Number);
	const last = new Date(Date.UTC(y, m, 0)).getUTCDate();
	return `${month}-${String(last).padStart(2, "0")}`;
}

/** "2026-10" → "October 2026" (always English with the year). */
export function formatMonth(month: string): string {
	const [y, m = 1] = month.split("-").map(Number);
	return `${MONTH_NAMES[m - 1] ?? ""} ${y}`;
}

/** "2026-10" + n months → "2026-11". */
export function addMonths(month: string, n: number): string {
	const [y = 0, m = 1] = month.split("-").map(Number);
	const d = new Date(Date.UTC(y, m - 1 + n, 1));
	return d.toISOString().slice(0, 7);
}

/** The month is over: monthEnd < today (BR-BNK-04: only ended months can be reconciled). */
export function isMonthEnded(month: string, today: string): boolean {
	return monthEnd(month) < day(today);
}

function closedOf(
	account: ReconAccount,
	closed: readonly ReconClosed[],
): ReconClosed[] {
	return closed
		.filter((c) => c.fkBankAccountID === account.id)
		.sort((a, b) => a.DateReconciledTo.localeCompare(b.DateReconciledTo));
}

/** Next month to reconcile (BR-BNK-05): the month after the latest closed one; none closed → the month of the
 *  cut-off date; no cut-off → `undefined`. */
export function nextMonthToReconcile(
	account: ReconAccount,
	closed: readonly ReconClosed[],
): string | undefined {
	const last = closedOf(account, closed).at(-1);
	if (last) return addMonths(monthKey(last.DateReconciledTo), 1);
	return account.DateTimeStamp ? monthKey(account.DateTimeStamp) : undefined;
}

/** Last reconciled date of an account (BR-BNK-15, REQ-BNK-09): latest DateReconciledTo; none closed → the day before
 *  the cut-off date; no cut-off → `undefined` (does not block). Dates on or before it are locked (CBR-09,
 *  MSG_GLOBAL_E27). Pass the BankAccount record and every BankAccountReconciled. */
export function lastReconciledDate(
	account: ReconAccount,
	closed: readonly ReconClosed[],
): string | undefined {
	const last = closedOf(account, closed).at(-1);
	if (last) return day(last.DateReconciledTo);
	if (!account.DateTimeStamp) return undefined;
	const d = new Date(`${day(account.DateTimeStamp)}T00:00:00Z`);
	d.setUTCDate(d.getUTCDate() - 1);
	return d.toISOString().slice(0, 10);
}

/** Months waiting (BR-BNK-19, Today "Months to reconcile"): one row per account that is active, not deleted, has a
 *  cut-off date and whose next month has ended; sorted by month. Caller passes TRUST accounts only
 *  (BankType.SystemCode "trust"). */
export function monthsToReconcile<A extends ReconAccount>(
	accounts: readonly A[],
	closed: readonly ReconClosed[],
	today: string,
): { account: A; month: string }[] {
	const out: { account: A; month: string }[] = [];
	for (const account of accounts) {
		if (account.ynIsActive === false || account.ynDeleted) continue;
		const month = nextMonthToReconcile(account, closed);
		if (month && isMonthEnded(month, today)) out.push({ account, month });
	}
	return out.sort(
		(a, b) =>
			a.month.localeCompare(b.month) ||
			a.account.id.localeCompare(b.account.id),
	);
}

// ── The six numbers ───────────────────────────────────────────────────────────────────────────────

export interface ComputeReconcileInput {
	accountId: string;
	month: string;
	/** "Balance on Statement"; `undefined` while empty (then the balance and the difference are `undefined`). */
	balanceOnStatement: number | undefined;
	transfers: readonly ReconTransfer[];
	/** `deposits` and `unfiledReceipts` come from `reconcileDepositInputs({ …, asAt: monthEnd(month) })` of
	 *  trust-balance.ts: amounts and states AS AT THE MONTH END (BR-BNK-08), so build them for this month. */
	deposits: readonly ReconDeposit[];
	unfiledReceipts: readonly ReconUnfiledReceipt[];
	txs: readonly ReconTx[];
	/** trustLiabilities(entries, entryTickets, accountId, monthEnd(month)) of trust-balance.ts. */
	trustLiabilities: number;
}

/** Result with the field names of BankAccountReconciled (spread into createBankAccountReconciled when closing). */
export interface ReconcileResult {
	DateReconciledFrom: string;
	DateReconciledTo: string;
	BalanceOnStatement: number | undefined;
	OutstandingCheques: number;
	OutstandingDeposits: number;
	BankErrors: number;
	ReconciledBalance: number | undefined;
	TrustLiabilities: number;
	Difference: number | undefined;
	/** |Difference| < 0.005 (BR-BNK-02). */
	isBalanced: boolean;
}

/** The six numbers of one account and month (BR-BNK-01, 02, 03, 07, 08, 09). Filters by account and dates itself:
 *  pass every row of `transfers` and `txs`; `deposits` and `unfiledReceipts` are built for this month by
 *  `reconcileDepositInputs` (trust-balance.ts). */
export function computeReconcile(
	input: ComputeReconcileInput,
): ReconcileResult {
	const { accountId, month } = input;
	const from = monthStart(month);
	const to = monthEnd(month);
	const open = (cleared: string | undefined) => !cleared || day(cleared) > to;
	const txs = input.txs.filter(
		(t) => t.fkBankAccountID === accountId && !t.ynDeleted,
	);

	const cheques =
		input.transfers
			.filter(
				(t) =>
					t.fkTrustBankAccountID === accountId &&
					t.method !== "trust-internal" &&
					day(t.Date) <= to &&
					!(t.reversedOn && day(t.reversedOn) <= to) &&
					open(t.DateCleared),
			)
			.reduce((s, t) => s + t.TotalAmount, 0) +
		txs
			.filter(
				(t) => t.type === "Opening outstanding cheque" && open(t.DateCleared),
			)
			.reduce((s, t) => s + t.DebitAmount, 0);

	// BR-BNK-08: receipts with TimeStamp ≤ to (already in `amount`) on a slip not reconciled by `to`, or on no slip.
	const depositsOut =
		input.deposits
			.filter((d) => d.fkBankAccountID === accountId && open(d.ReconciledDate))
			.reduce((s, d) => s + d.amount, 0) +
		input.unfiledReceipts
			.filter((r) => r.fkBankAccountID === accountId && day(r.TimeStamp) <= to)
			.reduce((s, r) => s + r.amount, 0) +
		txs
			.filter(
				(t) => t.type === "Opening outstanding deposit" && open(t.DateCleared),
			)
			.reduce((s, t) => s + t.CreditAmount, 0);

	const errors = txs
		.filter(
			(t) =>
				t.type === "Adjustment" && day(t.Date) >= from && day(t.Date) <= to,
		)
		.reduce((s, t) => s + t.CreditAmount - t.DebitAmount, 0);

	const OutstandingCheques = cents(cheques);
	const OutstandingDeposits = cents(depositsOut);
	const BankErrors = cents(errors);
	const TrustLiabilities = cents(input.trustLiabilities);
	const bos = input.balanceOnStatement;
	const ReconciledBalance =
		bos === undefined
			? undefined
			: cents(bos - OutstandingCheques + OutstandingDeposits + BankErrors);
	const Difference =
		ReconciledBalance === undefined
			? undefined
			: cents(ReconciledBalance - TrustLiabilities);
	return {
		DateReconciledFrom: from,
		DateReconciledTo: to,
		BalanceOnStatement: bos,
		OutstandingCheques,
		OutstandingDeposits,
		BankErrors,
		ReconciledBalance,
		TrustLiabilities,
		Difference,
		isBalanced: Difference !== undefined && Math.abs(Difference) < 0.005,
	};
}
