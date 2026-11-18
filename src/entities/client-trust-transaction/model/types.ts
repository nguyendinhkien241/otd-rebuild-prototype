export const ClientTrustTransactionCreditCardTypeValues = [
	"visa",
	"mc",
	"amex",
] as const;
export type ClientTrustTransactionCreditCardType =
	(typeof ClientTrustTransactionCreditCardTypeValues)[number];
export const ClientTrustTransactionCreditCardTypeLabels: Record<
	ClientTrustTransactionCreditCardType,
	string
> = {
	visa: "VISA",
	mc: "M/C",
	amex: "AMEX",
};

export interface ClientTrustTransaction {
	id: string;
	fkClientID: string;
	fkClientTrustTransactionStatusID: string;
	fkBankAccountID: string;
	fkOfficeReceivingPaymentID: string;
	DateTimeStamp: string;
	TimeStamp: string;
	Credit: number;
	Debit: number;
	fkDepositID?: string;
	fkClientTrustTransferID?: string;
	fkPaymentTypeID?: string;
	CreditCardType?: ClientTrustTransactionCreditCardType;
	NameOnCheque?: string;
	PaymentReceivedFrom?: string;
	ChequeNumber?: string;
	ynCleared: boolean;
	ynClearedByDeposit: boolean;
	fkReversedEntryID?: string;
	Reason?: string;
	fkUserID: string;
	DateBounced?: string;
	ReceiptNumber?: number;
	fkSnapshotID?: string;
}

export type ClientTrustTransactionInput = Omit<ClientTrustTransaction, "id">;
