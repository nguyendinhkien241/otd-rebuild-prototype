"use client";

import { useMemo } from "react";
import { useCases } from "@/entities/case";
import { useClients } from "@/entities/client";
import { useCosts } from "@/entities/cost";
import { useInvoices } from "@/entities/invoice";
import { useTaxRates } from "@/entities/tax-rate";
import { useTickets } from "@/entities/ticket";
import { useTicketBillables } from "@/entities/ticket-billable";

/** Everything the billing page of one ticket reads: the ticket, its case and client, its fee lines and
 *  disbursements not deleted, its invoices, and the lists the CAP and the invoice issue need. */
export function useTicketBilling(ticketId: string) {
	const tickets = useTickets();
	const cases = useCases();
	const clients = useClients();
	const allFees = useTicketBillables();
	const allCosts = useCosts();
	const allInvoices = useInvoices();
	const taxRates = useTaxRates();
	return useMemo(() => {
		const ticket = tickets.find((t) => t.id === ticketId && !t.ynDeleted);
		const kase = ticket
			? cases.find((c) => c.id === ticket.fkTicketFileNumberID)
			: undefined;
		const client = ticket
			? clients.find((c) => c.id === ticket.fkClientID)
			: undefined;
		return {
			ticket,
			kase,
			client,
			fees: allFees.filter((l) => l.fkTicketID === ticketId && !l.ynDeleted),
			costs: allCosts.filter((c) => c.fkTicketID === ticketId && !c.ynDeleted),
			invoices: allInvoices.filter((i) => i.fkTicketID === ticketId),
			allFees,
			allInvoices,
			taxRates,
			caseTicketIds: kase
				? tickets
						.filter((t) => t.fkTicketFileNumberID === kase.id && !t.ynDeleted)
						.map((t) => t.id)
				: [],
		};
	}, [
		ticketId,
		tickets,
		cases,
		clients,
		allFees,
		allCosts,
		allInvoices,
		taxRates,
	]);
}
