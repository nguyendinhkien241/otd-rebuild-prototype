import type { Disposition, DispositionSystemCode } from "./model/types";

const coded = (
	n: number,
	Description: string,
	SystemCode: DispositionSystemCode,
): Disposition => ({
	id: `dsp-${String(n).padStart(4, "0")}`,
	Description,
	SystemCode,
	ynIsActive: true,
	ynDeleted: false,
});

export const mockDispositions: Disposition[] = [
	coded(1, "Guilty At Trial", "guilty-at-trial"),
	coded(2, "SIA", "sia"),
	coded(3, "Guilty Plea", "guilty-plea"),
	coded(4, "Not Retained", "not-retained"),
	coded(5, "No Go", "no-go"),
	coded(6, "CNF", "cnf"),
	coded(7, "Motion", "motion"),
	{
		id: "dsp-0008",
		Description: "Withdrawn",
		ynIsActive: true,
		ynDeleted: false,
	},
	{
		id: "dsp-0009",
		Description: "Reduced",
		ynIsActive: true,
		ynDeleted: false,
	},
	{
		id: "dsp-0010",
		Description: "Stay of Proceedings",
		ynIsActive: false,
		ynDeleted: false,
	},
	{
		id: "dsp-0011",
		Description: "Test Disposition",
		ynIsActive: false,
		ynDeleted: true,
	},
];
