import type { ContactMethod } from "./model/types";

const row = (
	n: number,
	Description: string,
	ynIsActive = true,
	ynDeleted = false,
): ContactMethod => ({
	id: `ctm-${String(n).padStart(4, "0")}`,
	Description,
	ynIsActive,
	ynDeleted,
});

export const mockContactMethods: ContactMethod[] = [
	{
		id: "ctm-0001",
		Description: "DISCRETE",
		SystemCode: "discrete",
		ynIsActive: true,
		ynDeleted: false,
	},
	row(2, "Phone"),
	row(3, "Email"),
	row(4, "Text Message"),
	row(5, "Mail"),
	row(6, "Fax", false),
	row(7, "Test Method", false, true),
];
