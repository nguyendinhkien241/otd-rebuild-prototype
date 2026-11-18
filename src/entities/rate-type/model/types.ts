export const RateTypeSystemCodeValues = ["flat"] as const;
export type RateTypeSystemCode = (typeof RateTypeSystemCodeValues)[number];
export const RateTypeSystemCodeLabels: Record<RateTypeSystemCode, string> = {
	flat: "Flat",
};

export interface RateType {
	id: string;
	RateType: string;
	SystemCode?: RateTypeSystemCode;
}

export type RateTypeInput = Omit<RateType, "id">;
