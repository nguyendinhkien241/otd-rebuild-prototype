import type { AppealOther } from "./model/types";

const row = (
	n: number,
	AppealOther: string,
	ynIsActive = true,
	ynDeleted = false,
): AppealOther => ({
	id: `apo-${String(n).padStart(4, "0")}`,
	AppealOther,
	ynIsActive,
	ynDeleted,
});

export const mockAppealOthers: AppealOther[] = [
	row(1, "Request stay of the penalty pending appeal"),
	row(2, "Request transcript of the trial"),
	row(3, "Request extension of time to appeal"),
	row(4, "Request costs", false),
	row(5, "Test Other", false, true),
];
