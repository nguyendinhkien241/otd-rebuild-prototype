export interface PaymentType {
	id: string;
	Description: string;
	ynRefund: boolean;
	SystemCode?: PaymentTypeSystemCode;
	ynIsActive: boolean;
	ynDeleted: boolean;
}

export type PaymentTypeInput = Omit<PaymentType, "id">;

export const PaymentTypeSystemCodeValues = [
	"cash",
	"cheque",
	"debit",
	"credit_card",
	"e_transfer",
	"refund_cash",
	"refund_cheque",
	"refund_debit",
	"refund_credit_card",
	"refund_e_transfer",
] as const;
export type PaymentTypeSystemCode =
	(typeof PaymentTypeSystemCodeValues)[number];
export const PaymentTypeSystemCodeLabels: Record<
	PaymentTypeSystemCode,
	string
> = {
	cash: "Cash",
	cheque: "Cheque",
	debit: "Debit",
	credit_card: "Credit card",
	e_transfer: "E-transfer",
	refund_cash: "Refund (cash)",
	refund_cheque: "Refund (cheque)",
	refund_debit: "Refund (debit)",
	refund_credit_card: "Refund (credit card)",
	refund_e_transfer: "Refund (e-transfer)",
};
