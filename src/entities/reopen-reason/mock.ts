import type { ReopenReason } from "./model/types";

const row = (
	n: number,
	Reason: string,
	ynIsActive = true,
	ynDeleted = false,
): ReopenReason => ({
	id: `rrs-${String(n).padStart(4, "0")}`,
	Reason,
	ynIsActive,
	ynDeleted,
});

export const mockReopenReasons: ReopenReason[] = [
	row(1, "Did not receive notice of trial"),
	row(2, "Illness on the court date"),
	row(3, "Incorrect address on file"),
	row(4, "Out of the country on the court date"),
	row(5, "Conflicting court appearance", false),
	row(6, "Test Reason", false, true),
];
