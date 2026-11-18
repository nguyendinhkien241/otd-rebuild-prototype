export const ClientTrustTransactionStatusSystemCodeValues = [
	"trust-receipt",
	"trust-payout",
	"trust-transfer-in",
	"trust-reversal",
	"trust-nsf",
	"trust-nsf-reversal",
	"trust-adjustment",
	"trust-opening",
] as const;
export type ClientTrustTransactionStatusSystemCode =
	(typeof ClientTrustTransactionStatusSystemCodeValues)[number];
export const ClientTrustTransactionStatusSystemCodeLabels: Record<
	ClientTrustTransactionStatusSystemCode,
	string
> = {
	"trust-receipt": "Trust Receipt",
	"trust-payout": "Trust Disbursement",
	"trust-transfer-in": "Transfer in",
	"trust-reversal": "Reversal",
	"trust-nsf": "NSF",
	"trust-nsf-reversal": "Undo NSF",
	"trust-adjustment": "Adjustment",
	"trust-opening": "Opening balance",
};

export interface ClientTrustTransactionStatus {
	id: string;
	Status: string;
	SystemCode: ClientTrustTransactionStatusSystemCode;
}

export type ClientTrustTransactionStatusInput = Omit<
	ClientTrustTransactionStatus,
	"id"
>;
