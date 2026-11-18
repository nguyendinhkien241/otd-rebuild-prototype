import type { ClientTrustTransferItems } from "./model/types";

// [fkClientTrustTransferID, fkClientTrustTransactionID (payout of the ticket), fkBillableID, fkCostID, Amount, PaymentOrder]
const ROWS: [
	string,
	string,
	string | undefined,
	string | undefined,
	number,
	number,
][] = [
	["ctf-0004", "ctt-0016", "tbl-0009", undefined, 169.5, 1],
	["ctf-0004", "ctt-0016", undefined, "cos-0004", 51, 2],
	["ctf-0006", "ctt-0021", "tbl-0010", undefined, 250, 1],
	["ctf-0008", "ctt-0033", "tbl-0022", undefined, 113, 1],
	["ctf-0009", "ctt-0037", "tbl-0022", undefined, 113, 1],
	["ctf-0010", "ctt-0042", "tbl-0049", undefined, 96.05, 1],
	["ctf-0010", "ctt-0043", "tbl-0055", undefined, 113, 2],
];

export const mockClientTrustTransferItems: ClientTrustTransferItems[] =
	ROWS.map(
		(
			[
				fkClientTrustTransferID,
				fkClientTrustTransactionID,
				fkBillableID,
				fkCostID,
				Amount,
				PaymentOrder,
			],
			i,
		) => ({
			id: `cti-${String(i + 1).padStart(4, "0")}`,
			fkClientTrustTransferID,
			fkClientTrustTransactionID,
			...(fkBillableID ? { fkBillableID } : {}),
			...(fkCostID ? { fkCostID } : {}),
			Amount,
			PaymentOrder,
		}),
	);
