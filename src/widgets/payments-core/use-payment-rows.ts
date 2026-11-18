"use client";

import { useMemo } from "react";
import { useClients } from "@/entities/client";
import { useCosts } from "@/entities/cost";
import { type Payment, usePayments } from "@/entities/payment";
import { useTickets } from "@/entities/ticket";
import { useTicketBillables } from "@/entities/ticket-billable";
import { owingByTicket } from "@/shared/lib/ticket-money";
import { type PaymentStatus, paymentStatus } from "./payment-status";

/** "Lastname, FirstName" (a business has only a last name). */
function clientName(
	c: { Lastname: string; FirstName?: string } | undefined,
): string {
	if (!c) return "";
	return c.FirstName ? `${c.Lastname}, ${c.FirstName}` : c.Lastname;
}

export interface PaymentRow {
	id: string;
	payment: Payment;
	ticketId: string;
	pot: string;
	clientId: string;
	client: string;
	receiptNumber: number | undefined;
	date: string;
	dateTimeStamp: string;
	type: Payment["RecordType"];
	amount: number;
	status: PaymentStatus | undefined;
	/** Amount still owing on the ticket (REQ-PAY-13, REQ-BIL-09). */
	ticketOwing: number;
}

/** Every payment record joined to its ticket and client, with the owing amount of its ticket. */
export function usePaymentRows(): PaymentRow[] {
	const payments = usePayments();
	const tickets = useTickets();
	const clients = useClients();
	const fees = useTicketBillables();
	const costs = useCosts();
	return useMemo(() => {
		const ticketById = new Map(tickets.map((t) => [t.id, t]));
		const clientById = new Map(clients.map((c) => [c.id, c]));
		const owing = owingByTicket(fees, costs);
		return payments.map((p) => {
			const ticket = ticketById.get(p.fkTicketID);
			return {
				id: p.id,
				payment: p,
				ticketId: p.fkTicketID,
				pot: ticket?.POT ?? "",
				clientId: p.fkClientID,
				client: clientName(clientById.get(p.fkClientID)),
				receiptNumber: p.ReceiptNumber,
				date: p.Date,
				dateTimeStamp: p.DateTimeStamp,
				type: p.RecordType,
				amount: p.Amount,
				status: paymentStatus(p),
				ticketOwing: owing.get(p.fkTicketID) ?? 0,
			};
		});
	}, [payments, tickets, clients, fees, costs]);
}
