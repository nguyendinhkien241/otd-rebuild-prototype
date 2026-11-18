export interface BillablePaymentEmails {
	id: string;
	fkClientTrustTransferID: string;
	fkClientID: string;
	fkTicketID: string;
	ynEmailSent: boolean;
}

export type BillablePaymentEmailsInput = Omit<BillablePaymentEmails, "id">;
