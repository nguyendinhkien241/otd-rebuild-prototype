import type { LicenceType } from "./model/types";

const row = (
	n: number,
	Description: string,
	ynIsActive = true,
	ynDeleted = false,
): LicenceType => ({
	id: `lct-${String(n).padStart(4, "0")}`,
	Description,
	ynIsActive,
	ynDeleted,
});

export const mockLicenceTypes: LicenceType[] = [
	row(1, "G"),
	row(2, "G2"),
	row(3, "G1"),
	row(4, "M"),
	row(5, "DZ"),
	row(6, "AZ"),
	row(7, "Out of Province"),
	row(8, "Out of Country"),
	row(9, "G2 (legacy entry)", false),
	row(10, "Test Licence", false, true),
];
