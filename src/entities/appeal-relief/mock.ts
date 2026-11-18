import type { AppealRelief } from "./model/types";

const row = (
	n: number,
	AppealRelief: string,
	ynIsActive = true,
	ynDeleted = false,
): AppealRelief => ({
	id: `apl-${String(n).padStart(4, "0")}`,
	AppealRelief,
	ynIsActive,
	ynDeleted,
});

export const mockAppealReliefs: AppealRelief[] = [
	row(1, "Set aside the conviction"),
	row(2, "Order a new trial"),
	row(3, "Reduce the fine"),
	row(4, "Substitute a finding of not guilty"),
	row(5, "Reduce the demerit points", false),
	row(6, "Test Relief", false, true),
];
