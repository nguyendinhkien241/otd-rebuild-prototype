export const ClientTrustTransferPurposeValues = [
	"trust-fee-payment",
	"trust-refund",
	"trust-transfer",
] as const;
export type ClientTrustTransferPurpose =
	(typeof ClientTrustTransferPurposeValues)[number];
export const ClientTrustTransferPurposeLabels: Record<
	ClientTrustTransferPurpose,
	string
> = {
	"trust-fee-payment": "Fee payment",
	"trust-refund": "Refund",
	"trust-transfer": "Trust transfer",
};

export interface ClientTrustTransfer {
	id: string;
	Purpose: ClientTrustTransferPurpose;
	VoucherNumber: number;
	Date: string;
	fkOfficeID: string;
	fkTrustBankAccountID: string;
	fkGenBankAccountID?: string;
	TotalAmount: number;
	RecipientName: string;
	ChequeNumber?: string;
	fkClientTrustTransferTypeID: string;
	Reason?: string;
	fkUserID: string;
	DateCleared?: string;
	fkDepositID?: string;
	fkCorrectsEntryID?: string;
	fkReplacesTransferID?: string;
	fkSnapshotID: string;
	fkReceiptSnapshotID?: string;
}

export type ClientTrustTransferInput = Omit<ClientTrustTransfer, "id">;
