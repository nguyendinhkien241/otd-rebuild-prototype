export interface TaxRate {
	id: string;
	TaxRateName: string;
	TaxRate: number;
	DateEffective: string;
	SystemCode?: TaxRateSystemCode;
	ynIsActive: boolean;
	ynDeleted: boolean;
}

export type TaxRateInput = Omit<TaxRate, "id">;

export const TaxRateSystemCodeValues = ["exempt", "mixed"] as const;
export type TaxRateSystemCode = (typeof TaxRateSystemCodeValues)[number];
export const TaxRateSystemCodeLabels: Record<TaxRateSystemCode, string> = {
	exempt: "Exempt",
	mixed: "Mixed",
};
