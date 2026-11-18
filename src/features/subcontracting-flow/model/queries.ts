import { useAgentCompanies } from "@/entities/agent-company";
import { useCases } from "@/entities/case";
import { clientTableName, useClients } from "@/entities/client";
import { type SubPayment, useSubPayments } from "@/entities/sub-payment";
import { useTickets } from "@/entities/ticket";
import { type PaymentStatus, paymentStatus } from "./derive";

/** One row of the Subcontracting list: a payment with its ticket, client and company (SCR-SUB-04). */
export interface PaymentRow {
	id: string;
	payment: SubPayment;
	ticketId: string;
	pot: string;
	caseId: string;
	fileNumber: number | undefined;
	client: string;
	clientId: string | undefined;
	agentCompany: string;
	status: PaymentStatus;
}

const STATUS_RANK: Record<PaymentStatus, number> = {
	Unpaid: 0,
	Paid: 1,
	Voided: 2,
	"Deleted with ticket": 3,
};

/** Every SubPayment (voided and deleted too) with ticket, client, company and status. Unpaid first, then the
 *  latest `DatePaid` first. */
export function usePaymentRows(): PaymentRow[] {
	const payments = useSubPayments();
	const tickets = useTickets();
	const cases = useCases();
	const clients = useClients();
	const companies = useAgentCompanies();
	const rows = payments.map((p): PaymentRow => {
		const t = tickets.find((x) => x.id === p.fkTicketID);
		const c = clients.find((x) => x.id === t?.fkClientID);
		const kase = cases.find((x) => x.id === t?.fkTicketFileNumberID);
		return {
			id: p.id,
			payment: p,
			ticketId: p.fkTicketID,
			pot: t?.POT ?? "",
			caseId: t?.fkTicketFileNumberID ?? "",
			fileNumber: kase?.FileNumber,
			client: clientTableName(c),
			clientId: c?.id,
			agentCompany:
				companies.find((x) => x.id === p.fkAgentID)?.CompanyName ?? "",
			status: paymentStatus(p),
		};
	});
	return rows.sort(
		(a, b) =>
			(a.status === "Unpaid" ? 0 : 1) - (b.status === "Unpaid" ? 0 : 1) ||
			(b.payment.DatePaid ?? "").localeCompare(a.payment.DatePaid ?? "") ||
			STATUS_RANK[a.status] - STATUS_RANK[b.status],
	);
}

/** The payments of one ticket, oldest first. */
export function useTicketPayments(ticketId: string): SubPayment[] {
	return useSubPayments()
		.filter((p) => p.fkTicketID === ticketId)
		.sort((a, b) => a.id.localeCompare(b.id));
}
