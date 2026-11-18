export interface AppealRelief {
	id: string;
	AppealRelief: string;
	ynIsActive: boolean;
	ynDeleted: boolean;
}

export type AppealReliefInput = Omit<AppealRelief, "id">;
