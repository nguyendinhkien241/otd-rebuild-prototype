import type { DepositTrustLine } from "./model/types";

// One row per receipt on a trust deposit slip (amount at the time of the deposit).
// [fkDepositTrustID, fkClientTrustTransactionID, fkPaymentTypeID, Amount, Client]
const ROWS: [string, string, string, number, string][] = [
	["dpt-0001", "ctt-0002", "pty-0001", 350, "Kwame Mensah"],
	["dpt-0001", "ctt-0003", "pty-0002", 300, "Samuel Okonkwo"],
	["dpt-0002", "ctt-0004", "pty-0002", 600, "Dmitri Volkov"],
	["dpt-0003", "ctt-0005", "pty-0005", 400, "Samuel Okonkwo"],
	["dpt-0003", "ctt-0006", "pty-0007", 300, "Samuel Okonkwo"],
	["dpt-0004", "ctt-0009", "pty-0001", 500, "Priya Raman"],
	["dpt-0004", "ctt-0012", "pty-0002", 300, "Kwame Mensah"],
	["dpt-0004", "ctt-0013", "pty-0002", 250, "Priya Raman"],
	["dpt-0004", "ctt-0014", "pty-0002", 200, "Jean-Luc Tremblay"],
	["dpt-0004", "ctt-0015", "pty-0001", 120, "Wei Zhang"],
	["dpt-0005", "ctt-0018", "pty-0002", 500, "Jean-Luc Tremblay"],
	["dpt-0006", "ctt-0022", "pty-0006", 400, "Jean-Luc Tremblay"],
	["dpt-0007", "ctt-0017", "pty-0002", 500, "Samuel Okonkwo"],
	["dpt-0007", "ctt-0023", "pty-0001", 1000, "Priya Raman"],
	["dpt-0008", "ctt-0028", "pty-0002", 250, "Wei Zhang"],
	["dpt-0009", "ctt-0029", "pty-0007", 700, "Dmitri Volkov"],
	["dpt-0010", "ctt-0032", "pty-0002", 800, "Jean-Luc Tremblay"],
	["dpt-0011", "ctt-0035", "pty-0005", 450, "Emily Johnston"],
	["dpt-0012", "ctt-0039", "pty-0001", 200, "Priyanka Sharma"],
	["dpt-0012", "ctt-0041", "pty-0002", 150, "Jamal Robinson"],
	["dpt-0013", "ctt-0045", "pty-0006", 200, "Noor Rahimi"],
];

export const mockDepositTrustLines: DepositTrustLine[] = ROWS.map(
	(
		[
			fkDepositTrustID,
			fkClientTrustTransactionID,
			fkPaymentTypeID,
			Amount,
			Client,
		],
		i,
	) => ({
		id: `dtl-${String(i + 1).padStart(4, "0")}`,
		fkDepositTrustID,
		fkClientTrustTransactionID,
		fkPaymentTypeID,
		Amount,
		Client,
	}),
);
