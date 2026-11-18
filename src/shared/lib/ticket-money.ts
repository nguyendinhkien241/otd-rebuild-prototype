/**
 * Money of fee lines (TicketBillable) and disbursements (Cost): owing, paid, CAP discount, invoice issue,
 * auto-bill and appearance-fee lines. Pure functions (demo of the billing rules, not real logic).
 *
 * The ONLY place these numbers are computed (DESIGN.md §5 "Tiền"); API and examples: plan/_shared.md.
 * Input types are structural with the field names of data.md, so entity records pass in as they are.
 * Do not import `@/entities` here: shared cannot depend on entities.
 *
 * Sources: REQ-BIL-03, 04, 06, 07, 09; BR-BIL-01, 03, 08, 09, 10, 11, 15, 17, 18, 21; CBR-14, CBR-22.
 */
import type { MessageCode } from "./messages";

// ── Input types (structural; pass entity records) ─────────────────────────────────────────────────

/** A fee line: TicketBillable. */
export interface FeeLine {
	id: string;
	fkTicketID: string;
	fkInvoiceID?: string;
	SubTotal: number;
	Total?: number;
	TotalPaid: number;
	WriteOffAmount: number;
	ynDeleted: boolean;
}

/** A fee line with what CAP and invoice issue need (TicketBillable). */
export interface CapLine extends FeeLine {
	DateCompleted: string;
	TimeEntered: string;
	fkTaxRateID: string;
}

/** A disbursement: Cost. */
export interface CostLine {
	id: string;
	fkTicketID: string;
	fkInvoiceID?: string;
	Amount: number;
	Balance: number;
	WriteOffAmount: number;
	ynDeleted: boolean;
}

/** A disbursement with its tax rate (Cost), for invoice issue (BR-BIL-21). */
export interface IssueCostLine extends CostLine {
	fkTaxRateID: string;
}

/** TaxRate. `TaxRate` is a percent (13 = 13%). */
export interface TaxRateRef {
	id: string;
	TaxRate: number;
	DateEffective: string;
	SystemCode?: string;
	ynIsActive: boolean;
	ynDeleted: boolean;
}

/** Invoice (only what the sums read). */
export interface InvoiceRef {
	id: string;
	Status: string;
}

/** Case fields of the CAP (BR-BIL-09): `FeeTotal` is the CAP, empty = no CAP. */
export interface CapCase {
	FeeTotal?: number;
	ynDisableCappedBilling: boolean;
}

// ── Rounding ──────────────────────────────────────────────────────────────────────────────────────

/** Round to the cent, half to even, like VBA `Round` (CBR-14). 0.125 -> 0.12, 0.135 -> 0.14. */
export function roundHalfEven(x: number): number {
	const scaled = Number((x * 100).toFixed(8));
	const floor = Math.floor(scaled);
	const r =
		Math.abs(scaled - floor - 0.5) < 1e-7
			? floor % 2 === 0
				? floor
				: floor + 1
			: Math.round(scaled);
	return r / 100 || 0;
}

/** Sum of amounts already in cents, without float noise (277.99999 -> 278). */
function cents(x: number): number {
	return Math.round(x * 100) / 100 || 0;
}

function sum<T>(rows: readonly T[], of: (row: T) => number): number {
	return cents(rows.reduce((s, r) => s + of(r), 0));
}

// ── One line ──────────────────────────────────────────────────────────────────────────────────────

/** Tax of a fee line = Rate × Qty × taxPercent / 100, rounded once to the cent half to even (BR-BIL-03, CBR-14). */
export function lineTax(rate: number, qty: number, taxPercent: number): number {
	return roundHalfEven((rate * qty * taxPercent) / 100);
}

/** TicketBillable.SubTotal = Rate × Qty + lineTax (BR-BIL-03); Rate × Qty is rounded to the cent only because money
 *  is stored in cents (CBR-14). Qty is not rounded (BR-BIL-02). */
export function lineSubTotal(
	rate: number,
	qty: number,
	taxPercent: number,
): number {
	return cents(roundHalfEven(rate * qty) + lineTax(rate, qty, taxPercent));
}

/** The line is on an invoice (Invoiced). Void puts lines back to Uninvoiced (BR-BIL-11). */
export function isInvoiced(line: { fkInvoiceID?: string }): boolean {
	return Boolean(line.fkInvoiceID);
}

/** Flag "not yet capped" (BR-BIL-17, D-CASE-66 "Not yet capped"): a fee line not deleted and not on an invoice.
 *  Its owing is the amount before the CAP discount. */
export function isBeforeCap(line: FeeLine): boolean {
	return !line.ynDeleted && !line.fkInvoiceID;
}

/** Fee of one fee line: `Total` when Invoiced, `SubTotal` when Uninvoiced; 0 when deleted (BR-BIL-17). */
export function feeAmount(line: FeeLine): number {
	if (line.ynDeleted) return 0;
	return line.fkInvoiceID ? (line.Total ?? 0) : line.SubTotal;
}

/** Owing of one fee line (BR-BIL-17): Invoiced `Total − TotalPaid − WriteOffAmount`;
 *  Uninvoiced `SubTotal − TotalPaid − WriteOffAmount` (before CAP: see `isBeforeCap`); 0 when deleted. */
export function feeOwing(line: FeeLine): number {
	if (line.ynDeleted) return 0;
	return cents(feeAmount(line) - line.TotalPaid - line.WriteOffAmount);
}

/** Owing of one disbursement = `Cost.Balance`; 0 when deleted (BR-BIL-17). */
export function costOwing(cost: CostLine): number {
	return cost.ynDeleted ? 0 : cost.Balance;
}

/** Paid of one disbursement = `Amount − Balance − WriteOffAmount` (BR-BIL-17, D-BIL-42); 0 when deleted. */
export function costPaid(cost: CostLine): number {
	return cost.ynDeleted
		? 0
		: cents(cost.Amount - cost.Balance - cost.WriteOffAmount);
}

// ── One ticket: the CALLER passes the lines of ONE ticket (filter by fkTicketID first) ──────────────
// Deleted lines are skipped here. Lines of several tickets throw: use owingByTicket or caseMoney.

function oneTicket(
	fn: string,
	fees: readonly { fkTicketID: string }[],
	costs: readonly { fkTicketID: string }[],
): void {
	const ids = new Set([...fees, ...costs].map((l) => l.fkTicketID));
	if (ids.size > 1)
		throw new Error(
			`${fn}: lines of ${ids.size} tickets. Filter by fkTicketID first, or use owingByTicket / caseMoney.`,
		);
}

/** Owing of a ticket = Σ feeOwing + Σ costOwing (REQ-BIL-09, BR-BIL-17). Caller filters to one ticket. */
export function ticketOwing(
	fees: readonly FeeLine[],
	costs: readonly CostLine[],
): number {
	oneTicket("ticketOwing", fees, costs);
	return cents(sum(fees, feeOwing) + sum(costs, costOwing));
}

/** Paid on a ticket = Σ TotalPaid + Σ costPaid (BR-BIL-17). Caller filters to one ticket. */
export function ticketPaid(
	fees: readonly FeeLine[],
	costs: readonly CostLine[],
): number {
	oneTicket("ticketPaid", fees, costs);
	return cents(
		sum(fees, (l) => (l.ynDeleted ? 0 : l.TotalPaid)) + sum(costs, costPaid),
	);
}

/** Written off on a ticket = Σ WriteOffAmount of fee lines and disbursements (BR-BIL-17). Caller filters to one ticket. */
export function ticketWriteOff(
	fees: readonly FeeLine[],
	costs: readonly CostLine[],
): number {
	oneTicket("ticketWriteOff", fees, costs);
	const w = (l: { ynDeleted: boolean; WriteOffAmount: number }) =>
		l.ynDeleted ? 0 : l.WriteOffAmount;
	return cents(sum(fees, w) + sum(costs, w));
}

/** Fee of a ticket = Σ feeAmount (Invoiced `Total`, Uninvoiced `SubTotal`) + Σ `Cost.Amount` (BR-BIL-17).
 *  Without disbursements ("Total Fee (Client)" of subcontracting, DOC-SUB-02): `ticketFee(fees, [])`.
 *  Caller filters to one ticket. */
export function ticketFee(
	fees: readonly FeeLine[],
	costs: readonly CostLine[],
): number {
	oneTicket("ticketFee", fees, costs);
	return cents(
		sum(fees, feeAmount) + sum(costs, (c) => (c.ynDeleted ? 0 : c.Amount)),
	);
}

// ── Several tickets / one Case: these functions filter by themselves ───────────────────────────────

/** Owing per ticket of every line passed (REQ-BIL-09): `Map<ticketId, owing>`. Groups by itself; skips deleted lines. */
export function owingByTicket(
	fees: readonly FeeLine[],
	costs: readonly CostLine[],
): Map<string, number> {
	const out = new Map<string, number>();
	const add = (ticketId: string, v: number) =>
		out.set(ticketId, cents((out.get(ticketId) ?? 0) + v));
	for (const l of fees) if (!l.ynDeleted) add(l.fkTicketID, feeOwing(l));
	for (const c of costs) if (!c.ynDeleted) add(c.fkTicketID, costOwing(c));
	return out;
}

export interface CaseMoney {
	/** "Total Fee" = Case.FeeTotal (the CAP). */
	feeTotal: number | undefined;
	/** "Amount in Trust" = Σ AVAILABLE trust of the tickets (D-GLOBAL-46, D-CASE-78). */
	inTrust: number;
	/** "Balance Owing" = Σ owing of the tickets (REQ-BIL-09). */
	owing: number;
	/** A fee line is not yet capped: show "Not yet capped" next to the owing (D-CASE-66). */
	beforeCap: boolean;
}

/** Money of one Case. Filters by itself: pass every line (`useTicketBillables()`, `useCosts()`) and the ids of the
 *  Case's tickets not deleted; `trust` is `trustBalances(...)` of trust-balance.ts (only `available` is read). */
export function caseMoney(
	feeTotal: number | undefined,
	ticketIds: readonly string[],
	fees: readonly FeeLine[],
	costs: readonly CostLine[],
	trust: ReadonlyMap<string, { available: number }>,
): CaseMoney {
	const ids = new Set(ticketIds);
	const caseFees = fees.filter((l) => ids.has(l.fkTicketID) && !l.ynDeleted);
	const caseCosts = costs.filter((c) => ids.has(c.fkTicketID) && !c.ynDeleted);
	return {
		feeTotal,
		inTrust: sum([...ids], (t) => trust.get(t)?.available ?? 0),
		owing: cents(sum(caseFees, feeOwing) + sum(caseCosts, costOwing)),
		beforeCap: caseFees.some(isBeforeCap),
	};
}

/** CAP baseline (BR-BIL-09 step 1): Σ `Total` of fee lines not deleted on an Issued invoice, over every ticket of
 *  the Case (fee lines only, appearance fees included, no Cost). Filters by itself: pass all lines and invoices. */
export function caseIssuedTotal(
	ticketIds: readonly string[],
	fees: readonly FeeLine[],
	invoices: readonly InvoiceRef[],
): number {
	const ids = new Set(ticketIds);
	const issued = new Set(
		invoices.filter((i) => i.Status === "Issued").map((i) => i.id),
	);
	return sum(
		fees.filter(
			(l) =>
				ids.has(l.fkTicketID) &&
				!l.ynDeleted &&
				l.fkInvoiceID !== undefined &&
				issued.has(l.fkInvoiceID),
		),
		(l) => l.Total ?? 0,
	);
}

/** Total of an invoice = Σ `Total` of its fee lines + Σ `Amount` of its disbursements (BR-BIL-15);
 *  `undefined` for a Void invoice (shown empty, BR-BIL-11). Filters by itself. */
export function invoiceTotal(
	invoice: InvoiceRef,
	fees: readonly FeeLine[],
	costs: readonly CostLine[],
): number | undefined {
	if (invoice.Status === "Void") return undefined;
	return cents(
		sum(
			fees.filter((l) => l.fkInvoiceID === invoice.id),
			(l) => l.Total ?? 0,
		) +
			sum(
				costs.filter((c) => c.fkInvoiceID === invoice.id),
				(c) => c.Amount,
			),
	);
}

// ── CAP discount ──────────────────────────────────────────────────────────────────────────────────

/** Result per fee line, field names of TicketBillable: spread into `updateTicketBillable(id, …)`. */
export interface CapResult {
	id: string;
	DiscountAmount: number;
	Total: number;
	TaxReal: number;
}

function taxPercent(id: string, taxRates: readonly TaxRateRef[]): number {
	return taxRates.find((t) => t.id === id)?.TaxRate ?? 0;
}

/** Capped fee discount of the fee lines of one invoice (BR-BIL-09), also the "try" amount of REQ-BIL-07.
 *  No CAP when `ynDisableCappedBilling` or `FeeTotal` empty: Total = SubTotal. Otherwise remaining = CAP − issuedTotal
 *  (`caseIssuedTotal`); lines in order DateCompleted, TimeEntered, id; each `Total = max(0, min(SubTotal, remaining))`,
 *  `DiscountAmount = SubTotal − Total`, `TaxReal = round(Total × p / (100 + p))` half to even.
 *  Returns one CapResult per line, in that order. Disbursements are outside the CAP (BR-BIL-15). */
export function capDiscount(
	lines: readonly CapLine[],
	capCase: CapCase,
	issuedTotal: number,
	taxRates: readonly TaxRateRef[],
): CapResult[] {
	const cap =
		capCase.ynDisableCappedBilling || capCase.FeeTotal === undefined
			? undefined
			: capCase.FeeTotal;
	let remaining = cap === undefined ? 0 : cents(cap - issuedTotal);
	const ordered = [...lines].sort(
		(a, b) =>
			a.DateCompleted.localeCompare(b.DateCompleted) ||
			a.TimeEntered.localeCompare(b.TimeEntered) ||
			a.id.localeCompare(b.id),
	);
	return ordered.map((l) => {
		const due =
			cap === undefined
				? l.SubTotal
				: Math.max(0, Math.min(l.SubTotal, remaining));
		if (cap !== undefined) remaining = cents(remaining - due);
		const p = taxPercent(l.fkTaxRateID, taxRates);
		return {
			id: l.id,
			DiscountAmount: cents(l.SubTotal - due),
			Total: cents(due),
			TaxReal: roundHalfEven((due * p) / (100 + p)),
		};
	});
}

// ── Invoice issue (REQ-BIL-06, REQ-BIL-07, BR-BIL-08) ────────────────────────────────────────────

export interface PlanInvoiceIssueInput {
	/** The ticket of every selected line; `fkOfficeLocationID` is the invoice office (REQ-CASE-27). */
	ticket: { id: string; fkOfficeLocationID: string };
	/** Selected fee lines (Uninvoiced) of this ticket. */
	fees: readonly CapLine[];
	/** Selected disbursements (Uninvoiced) of this ticket. */
	costs: readonly IssueCostLine[];
	/** The Case of the ticket (CAP and switch). */
	capCase: CapCase;
	/** `caseIssuedTotal(ticketIds of the Case, all fee lines, all invoices)`. */
	issuedTotal: number;
	taxRates: readonly TaxRateRef[];
	/** `() => issueNumber("invoice")`. Called once, and only when every check passed: a failed issue takes no number. */
	nextInvoiceNumber: () => number | undefined;
	/** Issued by (Invoice.fkUserID, SnapShot.fkUserID). */
	userId: string;
	now: Date;
}

export type InvoiceIssueError = {
	error: Extract<
		MessageCode,
		"MSG_GLOBAL_E25" | "MSG_GLOBAL_E05" | "MSG_BIL_E07" | "MSG_GLOBAL_E15"
	>;
	/** Lines that caused it (empty for E25 and E15). */
	lineIds: string[];
};

export interface InvoiceIssuePlan {
	error?: undefined;
	invoiceNumber: number;
	/** `createSnapShot(plan.snapshot)` first: the invoice needs its id. */
	snapshot: {
		fkTicketID: string;
		FileName: number;
		FileNameFull: string;
		ReportName: string;
		ReportCode: string;
		DateCreated: string;
		TimeCreated: string;
		ynIsPDF: true;
		ynArchived: false;
		fkUserID: string;
		ynDeleted: false;
	};
	/** `createInvoice({ ...plan.invoice, fkSnapshotID: snap.id })`. */
	invoice: {
		InvoiceNumber: number;
		fkTicketID: string;
		InvoiceDate: string;
		fkOfficeID: string;
		fkUserID: string;
		Status: "Issued";
	};
	/** `updateTicketBillable(id, { ...cap, fkInvoiceID: inv.id })` for each. */
	feeUpdates: CapResult[];
	/** `updateCost(id, { fkInvoiceID: inv.id })` for each. */
	costIds: string[];
	/** Printed sums (BR-BIL-09 step 5, BR-BIL-15). */
	totals: {
		/** Σ SubTotal of the fee lines (before discount). */
		feesSubTotal: number;
		/** "Balance adjustment for block fee" = Σ DiscountAmount. */
		discount: number;
		/** Fees after discount = Σ Total. */
		fees: number;
		/** "Tax amount included" = Σ TaxReal. */
		taxIncluded: number;
		/** Disbursements = Σ Cost.Amount. */
		disbursements: number;
		/** Invoice total = fees + disbursements. */
		total: number;
	};
}

function pad2(n: number): string {
	return String(n).padStart(2, "0");
}
/** Local date "YYYY-MM-DD". */
function dateOf(d: Date): string {
	return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
}
/** Local time "HH:mm". */
function timeOf(d: Date): string {
	return `${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
}

/** Plan of one invoice issue: checks, CAP discount, the records to write. Does not write anything.
 *  Checks in order: nothing selected → MSG_GLOBAL_E25 (BR-BIL-08); a line already invoiced, deleted or of another
 *  ticket → MSG_GLOBAL_E05 (BR-BIL-10); a line taxed `mixed` → MSG_BIL_E07 (BR-BIL-21); no invoice number →
 *  MSG_GLOBAL_E15 (BR-FIRM-14). The caller then only calls create and update (see plan/_shared.md). */
export function planInvoiceIssue(
	input: PlanInvoiceIssueInput,
): InvoiceIssuePlan | InvoiceIssueError {
	const { ticket, fees, costs, capCase, issuedTotal, taxRates } = input;
	if (fees.length + costs.length === 0)
		return { error: "MSG_GLOBAL_E25", lineIds: [] };
	const stale = [...fees, ...costs].filter(
		(l) => l.fkInvoiceID || l.ynDeleted || l.fkTicketID !== ticket.id,
	);
	if (stale.length)
		return { error: "MSG_GLOBAL_E05", lineIds: stale.map((l) => l.id) };
	const mixed = [...fees, ...costs].filter((l) => {
		const rate = taxRates.find((t) => t.id === l.fkTaxRateID);
		return !rate || rate.SystemCode === "mixed";
	});
	if (mixed.length)
		return { error: "MSG_BIL_E07", lineIds: mixed.map((l) => l.id) };
	const number = input.nextInvoiceNumber();
	if (number === undefined) return { error: "MSG_GLOBAL_E15", lineIds: [] };

	const feeUpdates = capDiscount(fees, capCase, issuedTotal, taxRates);
	const feesSubTotal = sum(fees, (l) => l.SubTotal);
	const feesTotal = sum(feeUpdates, (u) => u.Total);
	const disbursements = sum(costs, (c) => c.Amount);
	const today = dateOf(input.now);
	return {
		invoiceNumber: number,
		snapshot: {
			fkTicketID: ticket.id,
			FileName: number,
			FileNameFull: `invoice-${number}.pdf`,
			ReportName: `Invoice ${number}`,
			ReportCode: "invoice",
			DateCreated: today,
			TimeCreated: timeOf(input.now),
			ynIsPDF: true,
			ynArchived: false,
			fkUserID: input.userId,
			ynDeleted: false,
		},
		invoice: {
			InvoiceNumber: number,
			fkTicketID: ticket.id,
			InvoiceDate: today,
			fkOfficeID: ticket.fkOfficeLocationID,
			fkUserID: input.userId,
			Status: "Issued",
		},
		feeUpdates,
		costIds: costs.map((c) => c.id),
		totals: {
			feesSubTotal,
			discount: sum(feeUpdates, (u) => u.DiscountAmount),
			fees: feesTotal,
			taxIncluded: sum(feeUpdates, (u) => u.TaxReal),
			disbursements,
			total: cents(feesTotal + disbursements),
		},
	};
}

// ── Auto-bill and appearance fee lines (REQ-BIL-03, REQ-BIL-04) ──────────────────────────────────

/** Tax rate of a new fee line (BR-BIL-03, BR-FIRM-15, BR-FIRM-16): the ticket's rate (REQ-CASE-26) when it exists,
 *  is not deleted and is in effect on `date`; a ticket taxed `mixed` takes the default rate
 *  (ProgramSettings.fkTaxRateID) when active and in effect. `undefined` = no valid rate → MSG_GLOBAL_E16. */
export function lineTaxRateFor(
	ticketTaxRateId: string,
	date: string,
	taxRates: readonly TaxRateRef[],
	defaultTaxRateId: string | undefined,
): TaxRateRef | undefined {
	const rate = taxRates.find((t) => t.id === ticketTaxRateId);
	if (!rate || rate.ynDeleted) return undefined;
	if (rate.SystemCode !== "mixed")
		return rate.DateEffective <= date ? rate : undefined;
	const def = taxRates.find(
		(t) => t.id === defaultTaxRateId && t.ynIsActive && !t.ynDeleted,
	);
	return def && def.DateEffective <= date ? def : undefined;
}

/** New TicketBillable ready for `createTicketBillable(draft)`. */
export interface FeeLineDraft {
	fkTicketID: string;
	fkClientID: string;
	fkBillableItemID: string;
	fkCaseTaskID?: string;
	Rate: number;
	fkRateTypeID: string;
	Qty: number;
	fkTaxRateID: string;
	Tax: number;
	SubTotal: number;
	TotalPaid: number;
	WriteOffAmount: number;
	DateCompleted: string;
	fkEmployeeID?: string;
	Comments?: string;
	DateEntered: string;
	TimeEntered: string;
	ynDeleted: false;
	ynDeletedWithTicket: false;
}

/** Why no line is made. Silent: "no-item", "already-billed" (BR-BIL-01, CBR-22). Tell the user: "no-config"
 *  (REQ-BIL-04 ALT-1, D-BIL-43), "invalid-tax" → `msg("MSG_GLOBAL_E16")` (REQ-BIL-03/04 ERR-1). */
export type BillLineSkip =
	| "no-item"
	| "already-billed"
	| "no-config"
	| "invalid-tax";

export type BillLineResult =
	| { draft: FeeLineDraft; reason?: undefined }
	| { draft: null; reason: BillLineSkip };

/** BillableItem. */
export interface BillableItemRef {
	id: string;
	FlatRate: number;
	ynDeleted: boolean;
}
/** Ticket (client and tax of the new line). */
export interface LineTicket {
	id: string;
	fkClientID: string;
	fkTaxRateID: string;
}
/** What every new auto line needs; build it once and spread it into planAutoBillLine / planAppearanceFee. */
export interface LineContext {
	items: readonly BillableItemRef[];
	taxRates: readonly TaxRateRef[];
	/** ProgramSettings.fkTaxRateID: the rate that replaces `mixed` (BR-FIRM-15). */
	defaultTaxRateId: string | undefined;
	/** RateType: the line takes the one with SystemCode `flat`. */
	rateTypes: readonly { id: string; SystemCode?: string }[];
	now: Date;
}

function flatDraft(
	ticket: LineTicket,
	item: BillableItemRef,
	date: string,
	ctx: LineContext,
	extra: Pick<FeeLineDraft, "fkCaseTaskID" | "fkEmployeeID" | "Comments">,
): BillLineResult {
	const rate = lineTaxRateFor(
		ticket.fkTaxRateID,
		date,
		ctx.taxRates,
		ctx.defaultTaxRateId,
	);
	if (!rate) return { draft: null, reason: "invalid-tax" };
	const flat = ctx.rateTypes.find((r) => r.SystemCode === "flat");
	return {
		draft: {
			fkTicketID: ticket.id,
			fkClientID: ticket.fkClientID,
			fkBillableItemID: item.id,
			Rate: item.FlatRate,
			fkRateTypeID: flat?.id ?? "",
			Qty: 1,
			fkTaxRateID: rate.id,
			Tax: lineTax(item.FlatRate, 1, rate.TaxRate),
			SubTotal: lineSubTotal(item.FlatRate, 1, rate.TaxRate),
			TotalPaid: 0,
			WriteOffAmount: 0,
			DateCompleted: date,
			DateEntered: dateOf(ctx.now),
			TimeEntered: `${dateOf(ctx.now)}T${timeOf(ctx.now)}:${pad2(ctx.now.getSeconds())}`,
			ynDeleted: false,
			ynDeletedWithTicket: false,
			...extra,
		},
	};
}

export interface PlanAutoBillInput extends LineContext {
	/** The task just Completed (CaseTask). `fkUserID` = completed by. */
	task: {
		id: string;
		TaskDescription: string;
		DateCompleted?: string;
		fkUserID?: string;
	};
	ticket: LineTicket;
	/** CaseTaskDescription (all; inactive still match, deleted do not). */
	descriptions: readonly {
		CaseTaskDescription: string;
		fkBillableDescriptionID?: string;
		ynDeleted: boolean;
	}[];
	/** TicketBillable (all): a line of this task not deleted means already billed (CBR-22). */
	fees: readonly { fkCaseTaskID?: string; ynDeleted: boolean }[];
}

/** Auto-bill line of a Completed task (REQ-BIL-03, BR-BIL-01): description matched trimmed and case-insensitive →
 *  BillableItem with FlatRate > 0 (inactive item too) → Rate = FlatRate, Qty 1, RateType flat, DateCompleted of the
 *  task, Comments "Auto Billing", fkCaseTaskID, fkEmployeeID = completed by. Then issue an invoice for that line
 *  alone with planInvoiceIssue; an issue error leaves the line Uninvoiced (BR-BIL-13). */
export function planAutoBillLine(input: PlanAutoBillInput): BillLineResult {
	const { task } = input;
	if (input.fees.some((f) => f.fkCaseTaskID === task.id && !f.ynDeleted))
		return { draft: null, reason: "already-billed" };
	const key = task.TaskDescription.trim().toLowerCase();
	const desc = input.descriptions.find(
		(d) => !d.ynDeleted && d.CaseTaskDescription.trim().toLowerCase() === key,
	);
	const item = input.items.find(
		(i) => i.id === desc?.fkBillableDescriptionID && !i.ynDeleted,
	);
	if (!item || !(item.FlatRate > 0)) return { draft: null, reason: "no-item" };
	return flatDraft(
		input.ticket,
		item,
		task.DateCompleted ?? dateOf(input.now),
		input,
		{
			fkCaseTaskID: task.id,
			fkEmployeeID: task.fkUserID,
			Comments: "Auto Billing",
		},
	);
}

/** Appearance fee code of the previous appearance type (BR-CASE-13 → CAT-APPEARANCEFEE-CODE):
 *  er → early-resolution, f-a → adjournment, s-d → set-date, any other (or none) → adjournment. */
export function appearanceFeeCode(
	ticketType: { SystemCode?: string } | undefined,
): "early-resolution" | "adjournment" | "set-date" {
	if (ticketType?.SystemCode === "er") return "early-resolution";
	if (ticketType?.SystemCode === "s-d") return "set-date";
	return "adjournment";
}

export interface PlanAppearanceFeeInput extends LineContext {
	/** One ticket of the Case (BR-CASE-13: each ticket not deleted and without Disposition). */
	ticket: LineTicket;
	/** TicketType of the PREVIOUS appearance (Case.fkTicketTypeID before New Court Date). */
	ticketType: { SystemCode?: string } | undefined;
	/** AutoBillingAction (all). */
	actions: readonly { id: string; SystemCode: string }[];
	/** AutoBilling (all). */
	autoBillings: readonly {
		fkAutoBillingActionID: string;
		fkBillableItemID: string;
	}[];
	/** The user who confirmed "New Court Date" (fkEmployeeID). */
	userId: string;
}

/** Appearance fee line (REQ-BIL-04, BR-BIL-18): code from the previous appearance type → AutoBillingAction →
 *  AutoBilling → BillableItem; Rate = FlatRate, Qty 1, RateType flat, date = today, fkEmployeeID = userId.
 *  No configuration or FlatRate 0 → "no-config". Then issue an invoice for that line alone with planInvoiceIssue. */
export function planAppearanceFee(
	input: PlanAppearanceFeeInput,
): BillLineResult {
	const code = appearanceFeeCode(input.ticketType);
	const action = input.actions.find((a) => a.SystemCode === code);
	const link = input.autoBillings.find(
		(b) => b.fkAutoBillingActionID === action?.id,
	);
	const item = input.items.find(
		(i) => i.id === link?.fkBillableItemID && !i.ynDeleted,
	);
	if (!item || !(item.FlatRate > 0))
		return { draft: null, reason: "no-config" };
	return flatDraft(input.ticket, item, dateOf(input.now), input, {
		fkEmployeeID: input.userId,
	});
}
