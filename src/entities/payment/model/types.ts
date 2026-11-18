export const PaymentRecordTypeValues = [
	"general-receipt",
	"refund",
	"bad-debt",
	"nsf-reversal",
	"trust-fee",
] as const;
export type PaymentRecordType = (typeof PaymentRecordTypeValues)[number];
export const PaymentRecordTypeLabels: Record<PaymentRecordType, string> = {
	"general-receipt": "Receipt",
	refund: "Refund",
	"bad-debt": "Bad Debt",
	"nsf-reversal": "NSF reversal",
	"trust-fee": "Trust fee",
};

export const PaymentCreditCardTypeValues = ["visa", "mc", "amex"] as const;
export type PaymentCreditCardType =
	(typeof PaymentCreditCardTypeValues)[number];
export const PaymentCreditCardTypeLabels: Record<
	PaymentCreditCardType,
	string
> = {
	visa: "VISA",
	mc: "M/C",
	amex: "AMEX",
};

export const PaymentRefundReasonValues = [
	"Bad Debt",
	"Not Retained",
	"Other",
] as const;
export type PaymentRefundReason = (typeof PaymentRefundReasonValues)[number];
export const PaymentRefundReasonLabels: Record<PaymentRefundReason, string> = {
	"Bad Debt": "Bad Debt",
	"Not Retained": "Not Retained",
	Other: "Other",
};

export const PaymentBalanceModeValues = [
	"LeaveBalance",
	"RemoveBalance",
] as const;
export type PaymentBalanceMode = (typeof PaymentBalanceModeValues)[number];
export const PaymentBalanceModeLabels: Record<PaymentBalanceMode, string> = {
	LeaveBalance: "Leave balance",
	RemoveBalance: "Remove balance",
};

export interface Payment {
	id: string;
	RecordType: PaymentRecordType;
	ReceiptNumber?: number;
	fkTicketID: string;
	fkClientID: string;
	Date: string;
	DateTimeStamp: string;
	Amount: number;
	fkPaymentTypeID?: string;
	CreditCardType?: PaymentCreditCardType;
	NameOnCheque?: string;
	ChequeDate?: string;
	PaymentReceivedFrom?: string;
	ChequeNumber?: string;
	RefundType?: string;
	RefundReason?: PaymentRefundReason;
	BalanceMode?: PaymentBalanceMode;
	Balance?: number;
	OldBalance?: number;
	TNR?: number;
	TNS?: number;
	fkDepositID?: string;
	fkSnapshotID?: string;
	fkOfficeReceivingPaymentID: string;
	fkBankAccountID?: string;
	fkTransferID?: string;
	fkOriginalPaymentID?: string;
	UnrecoveredAmount?: number;
	ynVoid: boolean;
	VoidReason?: string;
	VoidDate?: string;
	fkVoidUserID?: string;
	ynNSF: boolean;
	NSFReason?: string;
	DateBounced?: string;
	fkUserID: string;
}

export type PaymentInput = Omit<Payment, "id">;
