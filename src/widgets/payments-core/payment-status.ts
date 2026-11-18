import type { Payment } from "@/entities/payment";

export type PaymentStatus = "Undeposited" | "Deposited" | "Voided" | "Returned";

/** State of a general receipt (SCR-PAY-06). Other record types have none. */
export function paymentStatus(p: Payment): PaymentStatus | undefined {
	if (p.RecordType !== "general-receipt") return undefined;
	if (p.ynVoid) return "Voided";
	if (p.ynNSF) return "Returned";
	if (p.fkDepositID) return "Deposited";
	return "Undeposited";
}
