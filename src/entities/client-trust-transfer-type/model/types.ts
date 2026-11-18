export const ClientTrustTransferTypeSystemCodeValues = [
	"trust-cheque",
	"trust-wire",
	"trust-internet-transfer",
	"trust-internal",
] as const;
export type ClientTrustTransferTypeSystemCode =
	(typeof ClientTrustTransferTypeSystemCodeValues)[number];
export const ClientTrustTransferTypeSystemCodeLabels: Record<
	ClientTrustTransferTypeSystemCode,
	string
> = {
	"trust-cheque": "Cheque",
	"trust-wire": "Wire",
	"trust-internet-transfer": "Internet transfer",
	"trust-internal": "Internal transfer",
};

export interface ClientTrustTransferType {
	id: string;
	Description: string;
	SystemCode: ClientTrustTransferTypeSystemCode;
}

export type ClientTrustTransferTypeInput = Omit<ClientTrustTransferType, "id">;
