import type { MotionReason } from "./model/types";

const row = (
	n: number,
	Reason: string,
	ShortForm?: string,
	ynIsActive = true,
	ynDeleted = false,
): MotionReason => ({
	id: `mtr-${String(n).padStart(4, "0")}`,
	Reason,
	ShortForm,
	ynIsActive,
	ynDeleted,
});

export const mockMotionReasons: MotionReason[] = [
	row(1, "Charter s.11(b) - unreasonable delay", "11(b)"),
	row(2, "Insufficient disclosure", "Disclosure"),
	row(3, "Extension of time to file", "Extension"),
	row(4, "Defendant unavailable on trial date", "Unavailable"),
	row(5, "Officer failed to attend", "No officer"),
	row(6, "Change of venue", undefined, false),
	row(7, "Test Reason", undefined, false, true),
];
