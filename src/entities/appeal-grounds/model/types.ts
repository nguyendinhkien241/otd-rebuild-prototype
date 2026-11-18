export interface AppealGrounds {
	id: string;
	AppealGrounds: string;
	ynIsActive: boolean;
	ynDeleted: boolean;
}

export type AppealGroundsInput = Omit<AppealGrounds, "id">;
