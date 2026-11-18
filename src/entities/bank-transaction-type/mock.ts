import type { BankTransactionType } from "./model/types";

// Fixed list loaded by the system; the two opening labels were chosen by the BA (D-BNK-27).
export const mockBankTransactionTypes: BankTransactionType[] = [
	{ id: "btt-0001", BankTransactionType: "Adjustment" },
	{ id: "btt-0002", BankTransactionType: "Opening outstanding cheque" },
	{ id: "btt-0003", BankTransactionType: "Opening outstanding deposit" },
];
