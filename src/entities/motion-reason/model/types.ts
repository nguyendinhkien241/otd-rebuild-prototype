export interface MotionReason {
	id: string;
	Reason: string;
	ShortForm?: string;
	ynIsActive: boolean;
	ynDeleted: boolean;
}

export type MotionReasonInput = Omit<MotionReason, "id">;
