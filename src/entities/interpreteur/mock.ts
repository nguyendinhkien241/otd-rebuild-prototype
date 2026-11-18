import type { Interpreteur } from "./model/types";

const row = (
	n: number,
	Language: string,
	ynIsActive = true,
	ynDeleted = false,
): Interpreteur => ({
	id: `ipr-${String(n).padStart(4, "0")}`,
	Language,
	ynIsActive,
	ynDeleted,
});

export const mockInterpreteurs: Interpreteur[] = [
	row(1, "Mandarin"),
	row(2, "Cantonese"),
	row(3, "Punjabi"),
	row(4, "Spanish"),
	row(5, "Portuguese"),
	row(6, "Tagalog"),
	row(7, "Arabic"),
	row(8, "Urdu"),
	row(9, "Italian", false),
	row(10, "Test Language", false, true),
];
