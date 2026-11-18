import type { ClientTrustTransferType } from "./model/types";

// Labels of the legacy system are still to be confirmed by the client (D-TRU-25); these are the catalog labels.
export const mockClientTrustTransferTypes: ClientTrustTransferType[] = [
	{ id: "ctr-0001", Description: "Cheque", SystemCode: "trust-cheque" },
	{ id: "ctr-0002", Description: "Wire", SystemCode: "trust-wire" },
	{
		id: "ctr-0003",
		Description: "Internet transfer",
		SystemCode: "trust-internet-transfer",
	},
	{
		id: "ctr-0004",
		Description: "Internal transfer",
		SystemCode: "trust-internal",
	},
];
