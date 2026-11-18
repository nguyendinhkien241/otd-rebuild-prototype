export interface OffenseSectionAct {
	id: string;
	ActName: string;
	ynIsActive: boolean;
	ynDeleted: boolean;
}

export type OffenseSectionActInput = Omit<OffenseSectionAct, "id">;
