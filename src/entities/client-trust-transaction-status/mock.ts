import type { ClientTrustTransactionStatus } from "./model/types";

// One seed row per code of CAT-TRUSTENTRY-TYPE-CODE, in catalog order.
export const mockClientTrustTransactionStatuses: ClientTrustTransactionStatus[] =
	[
		{ id: "cts-0001", Status: "Trust Receipt", SystemCode: "trust-receipt" },
		{
			id: "cts-0002",
			Status: "Trust Disbursement",
			SystemCode: "trust-payout",
		},
		{ id: "cts-0003", Status: "Transfer in", SystemCode: "trust-transfer-in" },
		{ id: "cts-0004", Status: "Reversal", SystemCode: "trust-reversal" },
		{ id: "cts-0005", Status: "NSF", SystemCode: "trust-nsf" },
		{ id: "cts-0006", Status: "Undo NSF", SystemCode: "trust-nsf-reversal" },
		{ id: "cts-0007", Status: "Adjustment", SystemCode: "trust-adjustment" },
		{ id: "cts-0008", Status: "Opening balance", SystemCode: "trust-opening" },
	];
