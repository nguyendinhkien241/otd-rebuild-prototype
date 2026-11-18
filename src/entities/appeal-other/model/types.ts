export interface AppealOther {
	id: string;
	AppealOther: string;
	ynIsActive: boolean;
	ynDeleted: boolean;
}

export type AppealOtherInput = Omit<AppealOther, "id">;
