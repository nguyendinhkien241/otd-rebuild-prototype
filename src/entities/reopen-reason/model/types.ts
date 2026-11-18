export interface ReopenReason {
	id: string;
	Reason: string;
	ynIsActive: boolean;
	ynDeleted: boolean;
}

export type ReopenReasonInput = Omit<ReopenReason, "id">;
