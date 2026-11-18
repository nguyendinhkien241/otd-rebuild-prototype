export interface SurchargeCalc {
	id: string;
	LowerRange: number;
	UpperRange?: number;
	SetAmount?: number;
	PercentAmount?: number;
	ynIsActive: boolean;
	ynDeleted: boolean;
}

export type SurchargeCalcInput = Omit<SurchargeCalc, "id">;
