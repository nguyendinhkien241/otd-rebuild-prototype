import type { AdditionalDisclosureItem } from "./model/types";

const DAY = 86_400_000;
const d = (n: number) =>
	new Date(Date.now() + n * DAY).toISOString().slice(0, 10);

export const mockAdditionalDisclosureItems: AdditionalDisclosureItem[] = [
	{
		id: "adi-0001",
		ShortForm: "Officer's notes",
		Description: "The officer's notes of the investigation",
		ynUsed: true,
		ynActive: true,
		ynDeleted: false,
	},
	{
		id: "adi-0002",
		ShortForm: "Notes, diagrams, reports, statements",
		Description:
			"Officer's notes, diagrams, reports, will say statements of all witnesses",
		ynUsed: true,
		ynActive: true,
		ynDeleted: false,
	},
	{
		id: "adi-0003",
		ShortForm: "Occurrence report",
		Description: "Police occurrence report",
		ynUsed: true,
		ynActive: true,
		ynDeleted: false,
	},
	{
		// Unused and active: can still be deleted.
		id: "adi-0004",
		ShortForm: "Recording",
		Description: "Video or audio recording of the stop",
		ynUsed: false,
		ynActive: true,
		ynDeleted: false,
	},
	{
		// Used, so it can only be deactivated (MSG_GLOBAL_E24); hidden from the picker.
		id: "adi-0005",
		ShortForm: "Radar calibration",
		Description: "Radar or lidar calibration and operator certificate records",
		ynUsed: true,
		ynActive: false,
		ynDeleted: false,
	},
	{
		// Unused and soft-deleted with a reason.
		id: "adi-0006",
		Description: "Duplicate of the officer's notes item",
		ynUsed: false,
		ynActive: false,
		ynDeleted: true,
		DeleteReason: "Duplicate entry",
		fkDeletedByUserID: "usr-0001",
		DateDeleted: `${d(-20)}T10:15:00`,
	},
];
