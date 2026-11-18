import type { DocumentType } from "./model/types";

const row = (
	n: number,
	DocumentType: string,
	ynIsActive = true,
	ynDeleted = false,
): DocumentType => ({
	id: `dct-${String(n).padStart(4, "0")}`,
	DocumentType,
	ynIsActive,
	ynDeleted,
});

export const mockDocumentTypes: DocumentType[] = [
	{
		id: "dct-0001",
		DocumentType: "OTHER",
		SystemCode: "other",
		ynIsActive: true,
		ynDeleted: false,
	},
	row(2, "Ticket Copy"),
	row(3, "Disclosure"),
	row(4, "Driver Abstract"),
	row(5, "Retainer Agreement"),
	row(6, "Correspondence"),
	row(7, "Court Notice"),
	row(8, "Old Form", false),
	row(9, "Test Document Type", false, true),
];
