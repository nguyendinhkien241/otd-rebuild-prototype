import type { AppealGrounds } from "./model/types";

const row = (
	n: number,
	AppealGrounds: string,
	ynIsActive = true,
	ynDeleted = false,
): AppealGrounds => ({
	id: `apg-${String(n).padStart(4, "0")}`,
	AppealGrounds,
	ynIsActive,
	ynDeleted,
});

export const mockAppealGrounds: AppealGrounds[] = [
	row(1, "The trial judge erred in law"),
	row(2, "The verdict is unreasonable given the evidence"),
	row(3, "Procedural unfairness at trial"),
	row(4, "The sentence is excessive"),
	row(5, "Fresh evidence", false),
	row(6, "Test Grounds", false, true),
];
