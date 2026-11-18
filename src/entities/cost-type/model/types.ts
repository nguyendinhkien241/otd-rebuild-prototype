export interface CostType {
	id: string;
	Description: string;
	ynTaxExempt: boolean;
	ynActive: boolean;
	ynDeleted: boolean;
}

export type CostTypeInput = Omit<CostType, "id">;
