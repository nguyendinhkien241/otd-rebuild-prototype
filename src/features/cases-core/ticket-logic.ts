"use client";

import { useMemo } from "react";
import type { CaseTask } from "@/entities/case-task";
import { createCaseTask } from "@/entities/case-task";
import type { Client } from "@/entities/client";
import { useClientTrustTransactionTickets } from "@/entities/client-trust-transaction-tickets";
import { useContactMethods } from "@/entities/contact-method";
import type { InitialTasks } from "@/entities/initial-tasks";
import { useInvoices } from "@/entities/invoice";
import { useSubPayments } from "@/entities/sub-payment";
import type { SurchargeCalc } from "@/entities/surcharge-calc";
import type { TaxRate } from "@/entities/tax-rate";
import type { Ticket, TicketTicketPart } from "@/entities/ticket";
import { localDate } from "@/shared/lib/format";
import { msg } from "@/shared/lib/messages";
import { roundHalfEven } from "@/shared/lib/ticket-money";

/** BR-CASE-04: the Part a POT number suggests. Spaces are ignored. Short numbers, numbers that start with two
 *  non-digits, and long mixed numbers that do not end in 7 digits after a letter are Part 3; the rest are Part 1. */
export function partFromPot(pot: string): TicketTicketPart {
	const s = pot.replace(/\s+/g, "");
	const isDigit = (c: string | undefined) => c !== undefined && /\d/.test(c);
	if (s.length < 8) return "part3";
	if (!isDigit(s[0]) && !isDigit(s[1])) return "part3";
	if (!/^\d+$/.test(s) && s.length > 8 && !/^\D.*\d{7}$/.test(s))
		return "part3";
	return "part1";
}

/** BR-CASE-18: Victim Fine Surcharge for a fine, from the active surcharge steps. */
export function victimFineSurcharge(
	fine: number,
	steps: readonly SurchargeCalc[],
): number {
	if (Number.isNaN(fine)) return 0;
	const step = steps.find(
		(s) =>
			!s.ynDeleted &&
			s.ynIsActive &&
			s.LowerRange <= fine &&
			fine <= (s.UpperRange ?? Number.POSITIVE_INFINITY),
	);
	if (!step) return 0;
	if (step.SetAmount !== undefined) return step.SetAmount;
	return roundHalfEven((fine * (step.PercentAmount ?? 0)) / 100);
}

/** The default tax rate on a day (BR-FIRM-15): not deleted, active, no system code, the latest effective on or
 *  before `day`. */
export function defaultTaxRateAt(
	taxRates: readonly TaxRate[],
	day: string,
): TaxRate | undefined {
	return [...taxRates]
		.filter(
			(t) =>
				!t.ynDeleted && t.ynIsActive && !t.SystemCode && t.DateEffective <= day,
		)
		.sort((a, b) => b.DateEffective.localeCompare(a.DateEffective))[0];
}

/** BR-CASE-23: the client asked to be handled discreetly. */
export function useIsDiscrete(client: Client | undefined): boolean {
	const methods = useContactMethods();
	return Boolean(
		client?.fkContactMethod &&
			methods.find((m) => m.id === client.fkContactMethod)?.SystemCode ===
				"discrete",
	);
}

/** CBR-02, CBR-03: why a ticket cannot be deleted. One sentence per violation (empty = it can be deleted). */
export function useDeleteBlockers(ticketId: string | undefined): string[] {
	const trust = useClientTrustTransactionTickets();
	const invoices = useInvoices();
	const subPayments = useSubPayments();
	return useMemo(() => {
		if (!ticketId) return [];
		const out: string[] = [];
		if (trust.some((t) => t.fkTicketID === ticketId))
			out.push(msg("MSG_GLOBAL_E02"));
		const issued = invoices.filter(
			(i) => i.fkTicketID === ticketId && i.Status === "Issued",
		);
		const paidSub = subPayments.some(
			(s) =>
				s.fkTicketID === ticketId && s.DatePaid && !s.ynVoid && !s.ynDeleted,
		);
		if (issued.length > 0 || paidSub)
			out.push(
				[
					msg("MSG_GLOBAL_E03"),
					issued.map((i) => `Invoice ${i.InvoiceNumber}`).join(", "),
				]
					.filter(Boolean)
					.join(" "),
			);
		return out;
	}, [ticketId, trust, invoices, subPayments]);
}

export type InitialTasksOutcome =
	| { kind: "no-template" }
	| { kind: "all-exist" }
	| { kind: "created"; count: number };

const norm = (s: string) => s.trim().toLowerCase();

/** BR-CASE-34: add the initial tasks of the ticket's Part that the ticket does not have yet. */
export function runInitialTasks(
	ticket: Pick<Ticket, "id" | "TicketPart">,
	templates: readonly InitialTasks[],
	existing: readonly CaseTask[],
): InitialTasksOutcome {
	const mine = templates.filter(
		(t) => !t.ynDeleted && t.TicketType === ticket.TicketPart,
	);
	if (mine.length === 0) return { kind: "no-template" };
	const have = new Set(
		existing
			.filter((t) => t.fkTicketID === ticket.id && !t.ynDeleted)
			.map((t) => norm(t.TaskDescription)),
	);
	const today = new Date();
	let count = 0;
	for (const t of mine) {
		if (have.has(norm(t.TaskDescription))) continue;
		const due = new Date(today);
		due.setDate(due.getDate() + t.NumberDays);
		const dueDay = localDate(due);
		createCaseTask({
			fkTicketID: ticket.id,
			TaskDescription: t.TaskDescription,
			DateEntered: localDate(today),
			DateDue: dueDay,
			ReminderDate: dueDay,
			ynShowOnCaseHistory: false,
			ynDeleted: false,
		});
		count += 1;
	}
	return count === 0 ? { kind: "all-exist" } : { kind: "created", count };
}
