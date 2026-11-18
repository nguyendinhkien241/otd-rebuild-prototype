import type { ConflictCheckWitness } from "./model/types";

const DAY = 86_400_000;
const d = (n: number) =>
	new Date(Date.now() + n * DAY).toISOString().slice(0, 10);

export const mockConflictCheckWitnesses: ConflictCheckWitness[] = [
	{
		id: "ccw-0001",
		fkWitnessID: "wit-0001",
		WitnessName: "Anita Brooks",
		DateOfCheck: d(-19),
		ResultsOfCheck: "No conflicts found.",
		fkUserID: "usr-0002",
	},
	{
		id: "ccw-0002",
		fkWitnessID: "wit-0004",
		WitnessName: "Grace Okonkwo",
		DateOfCheck: d(-28),
		ResultsOfCheck:
			"Client Okonkwo, Samuel (112 Kingston Rd, Scarborough): same address, ticket 62749311.",
		fkUserID: "usr-0003",
	},
	{
		id: "ccw-0003",
		fkWitnessID: "wit-0007",
		WitnessName: "Jean-Luc Tremblay",
		DateOfCheck: d(-24),
		ResultsOfCheck:
			"Client Tremblay, Jean-Luc (DISCRETE): same name and phone.\nClient Pryce, Gordon (Deleted): none.",
		fkUserID: "usr-0004",
	},
	{
		id: "ccw-0004",
		fkWitnessID: "wit-0005",
		WitnessName: "Robert Singh",
		DateOfCheck: d(-38),
		ResultsOfCheck: "No conflicts found.",
		fkUserID: "usr-0005",
	},
	{
		// The witness was removed from the ticket (BR-CASE-21): fkWitnessID empty, name kept.
		id: "ccw-0005",
		WitnessName: "Helen Marsh",
		DateOfCheck: d(-60),
		ResultsOfCheck: "No conflicts found.",
		fkUserID: "usr-0002",
	},
	{
		id: "ccw-0006",
		fkWitnessID: "wit-0004",
		WitnessName: "Grace Okonkwo",
		DateOfCheck: d(-5),
		ResultsOfCheck:
			"Client Okonkwo, Samuel (112 Kingston Rd, Scarborough): same address, ticket 62749311.",
		fkUserID: "usr-0001",
	},
];
