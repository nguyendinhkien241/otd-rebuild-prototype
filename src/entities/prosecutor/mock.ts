import type { Prosecutor } from "./model/types";

const row = (
	n: number,
	Description: string,
	active = true,
	deleted = false,
): Prosecutor => ({
	id: `psc-${String(n).padStart(4, "0")}`,
	Description,
	ynIsActive: active,
	ynDeleted: deleted,
});

export const mockProsecutors: Prosecutor[] = [
	row(1, "A. Whitmore - City of Toronto"),
	row(2, "R. Desai - City of Toronto"),
	row(3, "K. Lafontaine - Region of Peel"),
	row(4, "S. Greenberg - Region of York"),
	row(5, "M. Okonkwo - Region of Durham"),
	row(6, "T. Brennan - City of Hamilton"),
	row(7, "L. Vasquez - Region of Peel", false),
	row(8, "Test Prosecutor", false, true),
];
