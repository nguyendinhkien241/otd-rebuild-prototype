import type { Source } from "./model/types";

const row = (
	n: number,
	Source: string,
	ynIsActive = true,
	ynDeleted = false,
): Source => ({
	id: `src-${String(n).padStart(4, "0")}`,
	Source,
	ynIsActive,
	ynDeleted,
});

export const mockSources: Source[] = [
	{
		id: "src-0001",
		Source: "Repeat",
		SystemCode: "repeat",
		ynIsActive: true,
		ynDeleted: false,
	},
	row(2, "Google Search"),
	row(3, "Referral - Friend or Family"),
	row(4, "Facebook"),
	row(5, "Walk-in"),
	row(6, "Referral - Lawyer"),
	row(7, "Yellow Pages", false),
	row(8, "Test Source", false, true),
];
