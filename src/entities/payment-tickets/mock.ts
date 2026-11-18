import type { PaymentTickets } from "./model/types";

// One row per refund Payment (pay-0013, pay-0015), equal to Payment.fkTicketID.
export const mockPaymentTickets: PaymentTickets[] = [
	{ id: "ptk-0001", fkPaymentID: "pay-0013", fkTicketID: "tkt-0026" },
	{ id: "ptk-0002", fkPaymentID: "pay-0015", fkTicketID: "tkt-0027" },
];
