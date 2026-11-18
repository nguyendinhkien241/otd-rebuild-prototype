import type { NumberSequence } from "./model/types";

export const mockNumberSequences: NumberSequence[] = [
	// Cases use FileNumber 23860-24240, so the next file number is 24241.
	{
		id: "nsq-0001",
		SequenceCode: "file-number",
		StartNumber: 23860,
		LastIssuedNumber: 24240,
	},
	{
		id: "nsq-0002",
		SequenceCode: "closed-file-number",
		StartNumber: 40100,
		LastIssuedNumber: 40793,
	},
	{
		id: "nsq-0003",
		SequenceCode: "invoice",
		StartNumber: 10001,
		LastIssuedNumber: 10052,
	},
	{
		id: "nsq-0004",
		SequenceCode: "receipt",
		StartNumber: 5001,
		LastIssuedNumber: 5050,
	},
	{
		id: "nsq-0005",
		SequenceCode: "deposit-slip",
		StartNumber: 301,
		LastIssuedNumber: 335,
	},
	// Trust vouchers 1..10 are issued by the trust mock (W2).
	{
		id: "nsq-0006",
		SequenceCode: "trust-disbursement",
		StartNumber: 1,
		LastIssuedNumber: 10,
	},
];
