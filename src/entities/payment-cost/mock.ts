import type { PaymentCost } from "./model/types";

// [fkPaymentID, fkCostID, PreviousBalance, PaymentOrder, AmountPaid, NewBalance]; pay-0027 is the Bad Debt (pays 0, balance cleared).
const ROWS: [string, string, number, number, number, number][] = [
	["pay-0001", "cos-0001", 16.95, 2, 16.95, 0],
	["pay-0003", "cos-0003", 51, 2, 51, 0],
	["pay-0004", "cos-0004", 51, 2, 51, 0],
	["pay-0007", "cos-0008", 16.95, 2, 16.95, 0],
	["pay-0018", "cos-0018", 51, 2, 51, 0],
	["pay-0026", "cos-0021", 51, 2, 51, 0],
	["pay-0027", "cos-0006", 30, 3, 0, 0],
	["pay-0029", "cos-0027", 16.95, 2, 16.95, 0],
	["pay-0030", "cos-0025", 51, 2, 51, 0],
];

export const mockPaymentCosts: PaymentCost[] = ROWS.map(
	(
		[
			fkPaymentID,
			fkCostID,
			PreviousBalance,
			PaymentOrder,
			AmountPaid,
			NewBalance,
		],
		i,
	) => ({
		id: `pco-${String(i + 1).padStart(4, "0")}`,
		fkPaymentID,
		fkCostID,
		PreviousBalance,
		PaymentOrder,
		AmountPaid,
		NewBalance,
	}),
);
