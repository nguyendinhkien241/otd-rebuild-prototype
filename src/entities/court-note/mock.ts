import type { CourtNote } from "./model/types";

const DAY = 86_400_000;
const d = (n: number) =>
	new Date(Date.now() + n * DAY).toISOString().slice(0, 10);

export const mockCourtNotes: CourtNote[] = [
	{
		id: "cnt-0001",
		fkCourtID: "crt-0001",
		NoteText:
			"Courtroom 3 doors open at 8:45. Arrive early for early resolution.",
		fkUserID: "usr-0002",
		DateEntered: `${d(-80)}T09:12:00`,
		ynDeleted: false,
	},
	{
		id: "cnt-0002",
		fkCourtID: "crt-0001",
		NoteText: "Prosecutor prefers disclosure requests by fax the week before.",
		fkUserID: "usr-0001",
		DateEntered: `${d(-35)}T14:40:00`,
		ynDeleted: false,
	},
	{
		id: "cnt-0003",
		fkCourtID: "crt-0001",
		NoteText: "Parking lot across the street is cheaper after 10 am.",
		fkUserID: "usr-0003",
		DateEntered: `${d(-12)}T11:05:00`,
		ynDeleted: false,
	},
	{
		id: "cnt-0004",
		fkCourtID: "crt-0002",
		NoteText: "Security line is long on Mondays; allow 20 extra minutes.",
		fkUserID: "usr-0002",
		DateEntered: `${d(-60)}T10:30:00`,
		ynDeleted: false,
	},
	{
		id: "cnt-0005",
		fkCourtID: "crt-0004",
		NoteText: "Trial requests must be filed in person at the Part I window.",
		fkUserID: "usr-0004",
		DateEntered: `${d(-48)}T13:15:00`,
		ynDeleted: false,
	},
	{
		id: "cnt-0006",
		fkCourtID: "crt-0005",
		NoteText: "Fax number changed; use the one on the court record.",
		fkUserID: "usr-0010",
		DateEntered: `${d(-20)}T16:02:00`,
		ynDeleted: false,
	},
	{
		// Removed by an admin: hidden from the Notes tab.
		id: "cnt-0007",
		fkCourtID: "crt-0001",
		NoteText: "Clerk Janet is on leave until spring.",
		fkUserID: "usr-0002",
		DateEntered: `${d(-90)}T08:50:00`,
		ynDeleted: true,
	},
];
