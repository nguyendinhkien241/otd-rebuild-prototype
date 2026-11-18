import type { ConflictCheck } from "./model/types";

const DAY = 86_400_000;
const d = (n: number) =>
	new Date(Date.now() + n * DAY).toISOString().slice(0, 10);
const dt = (n: number, time: string) => `${d(n)}T${time}`;

const NONE = "No conflicts found.";

export const mockConflictChecks: ConflictCheck[] = [
	{
		id: "cfc-0001",
		fkClientID: "cli-0001",
		DateOfCheck: dt(-379, "10:12:44"),
		ResultsOfCheck: NONE,
	},
	{
		id: "cfc-0002",
		fkClientID: "cli-0001",
		DateOfCheck: dt(-60, "14:03:10"),
		ResultsOfCheck: NONE,
	},
	{
		id: "cfc-0003",
		fkClientID: "cli-0002",
		DateOfCheck: dt(-378, "09:41:02"),
		ResultsOfCheck: NONE,
	},
	{
		id: "cfc-0004",
		fkClientID: "cli-0002",
		DateOfCheck: dt(-120, "11:20:31"),
		ResultsOfCheck:
			"Witness Okonkwo, Grace (112 Kingston Rd, Scarborough) on ticket P26-481733 of client Raman, Priya.\nWitness Okonkwo, Samuel (Deleted) on ticket 62749311 of client Pryce, Gordon (Deleted).",
	},
	{
		id: "cfc-0005",
		fkClientID: "cli-0003",
		DateOfCheck: dt(-376, "15:55:18"),
		ResultsOfCheck: NONE,
	},
	{
		id: "cfc-0006",
		fkClientID: "cli-0004",
		DateOfCheck: dt(-372, "08:30:00"),
		ResultsOfCheck:
			"Witness Tremblay, Jean-Luc (DISCRETE client) matches client Tremblay, Jean-Luc on ticket 51928374.",
	},
	{
		id: "cfc-0007",
		fkClientID: "cli-0005",
		DateOfCheck: dt(-370, "13:47:09"),
		ResultsOfCheck: NONE,
	},
	{
		id: "cfc-0008",
		fkClientID: "cli-0006",
		DateOfCheck: dt(-368, "10:05:55"),
		ResultsOfCheck: NONE,
	},
	{
		id: "cfc-0009",
		fkClientID: "cli-0033",
		DateOfCheck: dt(-314, "16:18:20"),
		ResultsOfCheck:
			"Client MacDonald, Sarah (123 Warden Ave, Markham) has the same name and address.",
	},
	{
		id: "cfc-0010",
		fkClientID: "cli-0011",
		DateOfCheck: dt(-358, "09:12:41"),
		ResultsOfCheck: NONE,
	},
	{
		id: "cfc-0011",
		fkClientID: "cli-0016",
		DateOfCheck: dt(-350, "11:59:03"),
		ResultsOfCheck: NONE,
	},
	{
		id: "cfc-0012",
		fkClientID: "cli-0024",
		DateOfCheck: dt(-332, "14:30:27"),
		ResultsOfCheck: NONE,
	},
	{
		id: "cfc-0013",
		fkClientID: "cli-0036",
		DateOfCheck: dt(-3, "10:44:12"),
		ResultsOfCheck: NONE,
	},
	{
		id: "cfc-0014",
		fkClientID: "cli-0039",
		DateOfCheck: dt(-1, "09:02:50"),
		ResultsOfCheck: NONE,
	},
	{
		id: "cfc-0015",
		fkClientID: "cli-0044",
		DateOfCheck: dt(-300, "12:10:00"),
		ResultsOfCheck: NONE,
	},
	{
		id: "cfc-0016",
		fkClientID: "cli-0045",
		DateOfCheck: dt(-290, "12:40:00"),
		ResultsOfCheck: NONE,
	},
];
