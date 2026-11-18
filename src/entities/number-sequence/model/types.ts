export interface NumberSequence {
	id: string;
	SequenceCode: NumberSequenceCode;
	StartNumber?: number;
	LastIssuedNumber?: number;
}

export type NumberSequenceInput = Omit<NumberSequence, "id">;

export const NumberSequenceCodeValues = [
	"file-number",
	"closed-file-number",
	"invoice",
	"receipt",
	"deposit-slip",
	"trust-disbursement",
] as const;
export type NumberSequenceCode = (typeof NumberSequenceCodeValues)[number];
export const NumberSequenceCodeLabels: Record<NumberSequenceCode, string> = {
	"file-number": "File number",
	"closed-file-number": "Closed-file number",
	invoice: "Invoice number",
	receipt: "Receipt number",
	"deposit-slip": "Deposit slip number",
	"trust-disbursement": "Trust disbursement voucher number",
};
