import type { Probation } from "./model/types";

const row = (
	n: number,
	ProbationDesc: string,
	ynIsActive = true,
	ynDeleted = false,
): Probation => ({
	id: `prb-${String(n).padStart(4, "0")}`,
	ProbationDesc,
	ynIsActive,
	ynDeleted,
});

export const mockProbations: Probation[] = [
	row(1, "6 months"),
	row(2, "12 months"),
	row(3, "18 months"),
	row(4, "24 months"),
	row(5, "Probation with conditions"),
	row(6, "3 months (discontinued)", false),
	row(7, "Test Probation", false, true),
];
