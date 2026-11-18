export interface ClientTrustTransferItems {
	id: string;
	fkClientTrustTransferID: string;
	fkClientTrustTransactionID: string;
	fkBillableID?: string;
	fkCostID?: string;
	Amount: number;
	PaymentOrder: number;
}

export type ClientTrustTransferItemsInput = Omit<
	ClientTrustTransferItems,
	"id"
>;
