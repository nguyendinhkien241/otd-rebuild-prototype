import type { AgentCompany } from "@/entities/agent-company";
import type { Case } from "@/entities/case";
import type { Client } from "@/entities/client";
import type { Cost } from "@/entities/cost";
import type { ProgramSettings } from "@/entities/program-settings";
import type { SubPayment } from "@/entities/sub-payment";
import type { TaxRate } from "@/entities/tax-rate";
import type { Ticket } from "@/entities/ticket";
import type { TicketBillable } from "@/entities/ticket-billable";
import {
	caseMoney,
	isBeforeCap,
	lineTaxRateFor,
	roundHalfEven,
	ticketFee,
	ticketPaid,
} from "@/shared/lib/ticket-money";
import { type PayLine, paidTo, paymentStatus, stillOwed } from "./derive";

export type ReportKind = "tbp" | "paid" | "incoming";

export const UNASSIGNED = "unassigned";

export interface ReportFilters {
	kind: ReportKind;
	from: string;
	to: string;
	/** "all", "unassigned" (TO BE PAID only) or an AgentCompany id. */
	agent: string;
	/** "all" or an Office id (Outgoing only). */
	office: string;
}

export interface ReportData {
	tickets: Ticket[];
	cases: Case[];
	clients: Client[];
	companies: AgentCompany[];
	payments: SubPayment[];
	fees: TicketBillable[];
	costs: Cost[];
	taxRates: TaxRate[];
	settings: ProgramSettings | undefined;
}

export interface TbpRow {
	id: string;
	recipient: string;
	intake: string;
	client: string;
	pot: string;
	totalFee: number;
	notCapped: boolean;
	subAmount: number;
	base: number;
	gst: number;
	paid: number;
}
export interface PaidRow {
	id: string;
	datePaid: string;
	paidTo: string;
	client: string;
	pot: string;
	totalFee?: number;
	notCapped: boolean;
	subAmount?: number;
	amountPaid: number;
	cheque: string;
}
export interface IncomingRow {
	id: string;
	from: string;
	fileNo: number;
	client: string;
	opened: string;
	totalFee?: number;
	paid: number;
	owing: number;
}

export type ReportResult =
	| {
			kind: "tbp";
			rows: TbpRow[];
			totals: {
				totalFee: number;
				subAmount: number;
				base: number;
				gst: number;
				paid: number;
			};
	  }
	| { kind: "paid"; rows: PaidRow[]; totals: { amountPaid: number } }
	| {
			kind: "incoming";
			rows: IncomingRow[];
			totals: { totalFee: number; paid: number; owing: number };
	  }
	| { kind: "blocked"; code: "MSG_GLOBAL_E16" };

const cents = (n: number) => Math.round(n * 100) / 100;
const sumOf = <T>(rows: T[], f: (r: T) => number | undefined) =>
	cents(rows.reduce((s, r) => s + (f(r) ?? 0), 0));
const inRange = (d: string | undefined, f: ReportFilters) =>
	Boolean(d) &&
	(d as string).slice(0, 10) >= f.from &&
	(d as string).slice(0, 10) <= f.to;

function clientName(clients: Client[], id: string): string {
	const c = clients.find((x) => x.id === id);
	return c ? `${c.Lastname}${c.FirstName ? `, ${c.FirstName}` : ""}` : "";
}

/** SCR-SUB-03 "View": compute one report (REQ-SUB-11, 12, 15). Money only through `ticket-money` (S8, S9). */
export function buildReport(d: ReportData, f: ReportFilters): ReportResult {
	const own = d.settings?.fkCompanyInstallID;
	const company = (id?: string) =>
		d.companies.find((c) => c.id === id)?.CompanyName ?? "";
	const feesOf = (id: string) => d.fees.filter((l) => l.fkTicketID === id);

	if (f.kind === "incoming") {
		const rows: IncomingRow[] = d.cases
			.filter(
				(c) =>
					!c.ynDeleted &&
					c.SubContractDirection === "incoming" &&
					inRange(c.DateOpened, f) &&
					(f.agent === "all" || c.fkIncomingCompanyID === f.agent),
			)
			.map((c) => {
				const ids = d.tickets
					.filter((t) => t.fkTicketFileNumberID === c.id && !t.ynDeleted)
					.map((t) => t.id);
				const paid = cents(
					ids.reduce(
						(s, id) =>
							s +
							ticketPaid(
								feesOf(id),
								d.costs.filter((x) => x.fkTicketID === id),
							),
						0,
					),
				);
				const owing = caseMoney(
					c.FeeTotal,
					ids,
					d.fees,
					d.costs,
					new Map(),
				).owing;
				return {
					id: c.id,
					from: company(c.fkIncomingCompanyID),
					fileNo: c.FileNumber,
					client: clientName(d.clients, c.fkClientID),
					opened: c.DateOpened,
					totalFee: c.FeeTotal,
					paid,
					owing,
				};
			})
			.sort(
				(a, b) =>
					a.from.localeCompare(b.from) || a.opened.localeCompare(b.opened),
			);
		return {
			kind: "incoming",
			rows,
			totals: {
				totalFee: sumOf(rows, (r) => r.totalFee),
				paid: sumOf(rows, (r) => r.paid),
				owing: sumOf(rows, (r) => r.owing),
			},
		};
	}

	const officeOk = (t: Ticket) =>
		f.office === "all" || t.fkOfficeLocationID === f.office;

	if (f.kind === "paid") {
		const firstOfTicket = new Set<string>();
		const rows: PaidRow[] = d.payments
			.filter((p) => {
				const t = d.tickets.find((x) => x.id === p.fkTicketID);
				return (
					paymentStatus(p) === "Paid" &&
					inRange(p.DatePaid, f) &&
					p.fkAgentID !== own &&
					(f.agent === "all" || p.fkAgentID === f.agent) &&
					(t ? officeOk(t) : false)
				);
			})
			.sort(
				(a, b) =>
					company(a.fkAgentID).localeCompare(company(b.fkAgentID)) ||
					(a.DatePaid ?? "").localeCompare(b.DatePaid ?? ""),
			)
			.map((p) => {
				const t = d.tickets.find((x) => x.id === p.fkTicketID);
				const fees = feesOf(p.fkTicketID);
				const first = !firstOfTicket.has(p.fkTicketID);
				firstOfTicket.add(p.fkTicketID);
				return {
					id: p.id,
					datePaid: p.DatePaid ?? "",
					paidTo: company(p.fkAgentID),
					client: t ? clientName(d.clients, t.fkClientID) : "",
					pot: t?.POT ?? "",
					totalFee: first ? ticketFee(fees, []) : undefined,
					notCapped: first && fees.some(isBeforeCap),
					subAmount: first ? t?.ReferralAmountToPay : undefined,
					amountPaid: p.Amount,
					cheque: p.ChequeNumber ?? "",
				};
			});
		return {
			kind: "paid",
			rows,
			totals: { amountPaid: sumOf(rows, (r) => r.amountPaid) },
		};
	}

	// TO BE PAID (BR-SUB-15, 16, 17, 19)
	const rows: TbpRow[] = [];
	for (const t of d.tickets) {
		if (t.ynDeleted || !inRange(t.Intake, f) || !officeOk(t)) continue;
		if (t.fkAgentID && t.fkAgentID === own) continue;
		const unassigned = !t.fkAgentID;
		if (unassigned && !((t.ReferralAmountToPay ?? 0) > 0)) continue;
		if (f.agent === UNASSIGNED && !unassigned) continue;
		if (f.agent !== "all" && f.agent !== UNASSIGNED && t.fkAgentID !== f.agent)
			continue;
		const lines: PayLine[] = d.payments
			.filter((p) => p.fkTicketID === t.id)
			.map((p) => ({
				fkAgentID: p.fkAgentID,
				Amount: p.Amount,
				status: paymentStatus(p),
			}));
		if (!(stillOwed(t.ReferralAmountToPay, t.fkAgentID, lines) > 0)) continue;
		const rate = lineTaxRateFor(
			t.fkTaxRateID,
			t.Intake,
			d.taxRates,
			d.settings?.fkTaxRateID,
		);
		if (!rate) return { kind: "blocked", code: "MSG_GLOBAL_E16" };
		const amount = t.ReferralAmountToPay ?? 0;
		const base = roundHalfEven(amount / (1 + rate.TaxRate / 100));
		const fees = feesOf(t.id);
		rows.push({
			id: t.id,
			recipient: unassigned ? "Unassigned" : company(t.fkAgentID),
			intake: t.Intake,
			client: clientName(d.clients, t.fkClientID),
			pot: t.POT,
			totalFee: ticketFee(fees, []),
			notCapped: fees.some(isBeforeCap),
			subAmount: amount,
			base,
			gst: cents(amount - base),
			paid: unassigned ? 0 : paidTo(lines, t.fkAgentID),
		});
	}
	rows.sort(
		(a, b) =>
			a.recipient.localeCompare(b.recipient) ||
			a.intake.localeCompare(b.intake),
	);
	return {
		kind: "tbp",
		rows,
		totals: {
			totalFee: sumOf(rows, (r) => r.totalFee),
			subAmount: sumOf(rows, (r) => r.subAmount),
			base: sumOf(rows, (r) => r.base),
			gst: sumOf(rows, (r) => r.gst),
			paid: sumOf(rows, (r) => r.paid),
		},
	};
}
