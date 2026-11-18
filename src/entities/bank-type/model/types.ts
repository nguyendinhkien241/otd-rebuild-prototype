export interface BankType {
	id: string;
	BankType: string;
	SystemCode: BankTypeSystemCode;
}

export type BankTypeInput = Omit<BankType, "id">;

export const BankTypeSystemCodeValues = ["general", "trust"] as const;
export type BankTypeSystemCode = (typeof BankTypeSystemCodeValues)[number];
export const BankTypeSystemCodeLabels: Record<BankTypeSystemCode, string> = {
	general: "General",
	trust: "Trust",
};
