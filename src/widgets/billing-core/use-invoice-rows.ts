"use client";

import { useMemo } from "react";
import { useCases } from "@/entities/case";
import { useClients } from "@/entities/client";
import { useCosts } from "@/entities/cost";
import { type Invoice, useInvoices } from "@/entities/invoice";
import { useTickets } from "@/entities/ticket";
import { useTicketBillables } from "@/entities/ticket-billable";
import { useUsers } from "@/entities/user";
import { invoiceTotal } from "@/shared/lib/ticket-money";
import { clientName } from "./client-name";

export interface InvoiceRow {
	id: string;
	invoice: Invoice;
	invoiceNumber: number;
	invoiceDate: string;
	ticketId: string;
	client: string;
	clientId: string | undefined;
	fileNumber: number | undefined;
	pot: string;
	status: Invoice["Status"];
	/** `undefined` for a Void invoice (BR-BIL-11, shown empty). */
	total: number | undefined;
	issuedBy: string;
}

/** Every invoice joined to its ticket, case, client and user, with its total (BR-BIL-15). */
export function useInvoiceRows(): InvoiceRow[] {
	const invoices = useInvoices();
	const tickets = useTickets();
	const cases = useCases();
	const clients = useClients();
	const users = useUsers();
	const fees = useTicketBillables();
	const costs = useCosts();
	return useMemo(() => {
		const ticketById = new Map(tickets.map((t) => [t.id, t]));
		const caseById = new Map(cases.map((c) => [c.id, c]));
		const clientById = new Map(clients.map((c) => [c.id, c]));
		const userById = new Map(users.map((u) => [u.id, u]));
		return invoices.map((invoice) => {
			const ticket = ticketById.get(invoice.fkTicketID);
			return {
				id: invoice.id,
				invoice,
				invoiceNumber: invoice.InvoiceNumber,
				invoiceDate: invoice.InvoiceDate,
				ticketId: invoice.fkTicketID,
				client: clientName(
					ticket ? clientById.get(ticket.fkClientID) : undefined,
				),
				clientId: ticket?.fkClientID,
				fileNumber: ticket
					? caseById.get(ticket.fkTicketFileNumberID)?.FileNumber
					: undefined,
				pot: ticket?.POT ?? "",
				status: invoice.Status,
				total: invoiceTotal(
					invoice,
					fees.filter((l) => l.fkInvoiceID === invoice.id && !l.ynDeleted),
					costs.filter((c) => c.fkInvoiceID === invoice.id && !c.ynDeleted),
				),
				issuedBy: userById.get(invoice.fkUserID)?.FullName ?? "",
			};
		});
	}, [invoices, tickets, cases, clients, users, fees, costs]);
}
