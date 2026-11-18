import type { Case, CaseFilingForm } from "./model/types";

const DAY = 86_400_000;
const d = (n: number) =>
	new Date(Date.now() + n * DAY).toISOString().slice(0, 10);
/** A day of the current calendar month, never in the future (k = 0 is today). */
const inMonth = (k: number) => d(-(k % new Date().getDate()));

// Ids of firm-setup lookups: usr-0001..0012, off-0001..0003, crt-0001..0008 (icn-000k of the same number),
// ofc-0001..0010, tty-0001 ER / tty-0002 F/A / tty-0003 S/D, agc-0001..0005.
// Read from the firm-setup mock: ipr-000k (Interpreteur), agt-000k (Agent).
const FORM: CaseFilingForm[] = [
	"form-3",
	"nia",
	"form-3",
	"form-4",
	"nia",
	"nia",
	"form-4",
	"form-3",
];
const TIMES = ["09:00", "10:30", "13:30", "14:00"];
const ROOMS = ["4A", "312", "B12", "201", "106"];
const NOTES = [
	"Client is concerned about demerit points and insurance.",
	"Client works shifts, call after 5 pm.",
	"Second offence in two years.",
	"Wants to attend in person.",
	"Prosecutor has been contacted about an early resolution.",
];
const FACTS = [
	"Stopped on the highway in clear weather, officer used radar.",
	"Ticket issued at a collision scene, no injuries.",
	"Client states the signage was covered by snow.",
	"Stop sign obscured by a tree branch according to the client.",
];
const round2 = (n: number) => Math.round(n * 100) / 100;

// [FileNumber, client, status, court (1-8), 1st appearance (days from today, null = none), TicketType (1-3, 0 = none), extra]
type Row = [
	number,
	string,
	"Open" | "Closed",
	number,
	number | null,
	number,
	Partial<Case>?,
];

const ROWS: Row[] = [
	[24240, "cli-0043", "Open", 6, 21, 1],
	[
		24233,
		"cli-0041",
		"Open",
		3,
		null,
		0,
		{ Notes: "Case opened, ticket still to be added." },
	],
	[24229, "cli-0039", "Open", 1, 12, 2],
	[24224, "cli-0038", "Open", 6, 5, 1],
	[24218, "cli-0037", "Open", 2, 30, 3],
	[24211, "cli-0036", "Open", 4, 2, 2, { Fee: 900 }],
	[24206, "cli-0035", "Open", 7, 9, 1, { "11BDate": d(-4) }],
	[24201, "cli-0034", "Open", 5, 45, 2],
	[24196, "cli-0033", "Open", 1, 6, 2],
	[24190, "cli-0032", "Open", 8, -3, 2],
	[24184, "cli-0031", "Open", 7, 16, 2],
	[24179, "cli-0030", "Open", 5, 1, 1],
	[24171, "cli-0029", "Closed", 3, -20, 3],
	[24166, "cli-0028", "Open", 6, 11, 2],
	[24160, "cli-0026", "Open", 3, 3, 2],
	[24153, "cli-0025", "Open", 2, -9, 2, { ynDisableCappedBilling: true }],
	[24147, "cli-0024", "Open", 4, 27, 3],
	[24141, "cli-0023", "Closed", 3, -35, 2],
	[24135, "cli-0022", "Open", 2, 7, 1],
	[24130, "cli-0021", "Open", 1, 19, 2],
	[
		24124,
		"cli-0020",
		"Open",
		7,
		null,
		0,
		{ Notes: "Waiting for the court to set a date." },
	],
	[
		24117,
		"cli-0001",
		"Open",
		1,
		4,
		2,
		{
			Fee: 1200,
			Notes: "Client prefers email. Available after 5 pm.",
			SpecialInstructions: "Do not call during working hours.",
			FactsOfCase: "Stopped on the Gardiner Expressway, officer used radar.",
			ynToAttend: true,
		},
	],
	[24111, "cli-0019", "Open", 3, -14, 2],
	[24104, "cli-0018", "Closed", 8, -60, 2],
	[
		24098,
		"cli-0017",
		"Open",
		6,
		33,
		2,
		{ SubContractDirection: "incoming", fkIncomingCompanyID: "agc-0002" },
	],
	[24090, "cli-0016", "Open", 4, 14, 3, { Fee: undefined }],
	[24083, "cli-0015", "Closed", 4, -48, 1],
	[
		24077,
		"cli-0014",
		"Open",
		7,
		5,
		2,
		{ SubContractDirection: "outgoing", Fee: 750 },
	],
	[24070, "cli-0013", "Open", 3, -6, 2],
	[24062, "cli-0012", "Open", 2, 23, 1],
	[24055, "cli-0011", "Closed", 1, -75, 3],
	[24048, "cli-0010", "Open", 5, 8, 2, { ynProBono: true, Fee: undefined }],
	[24041, "cli-0009", "Open", 8, 37, 1],
	[24035, "cli-0008", "Open", 8, -2, 2],
	[24028, "cli-0007", "Open", 6, 13, 2, { Interpreteur: "ipr-0002" }],
	[
		24020,
		"cli-0006",
		"Open",
		4,
		null,
		0,
		{ Notes: "Client has not brought the ticket yet." },
	],
	[
		24012,
		"cli-0005",
		"Open",
		4,
		18,
		2,
		{ ynAccident: true, ynCVOR: true, Fee: 1800 },
	],
	[24004, "cli-0004", "Open", 7, 10, 2],
	[23996, "cli-0004", "Closed", 1, -120, 3],
	[23987, "cli-0003", "Open", 3, 25, 1],
	[23979, "cli-0003", "Closed", 3, -90, 2],
	[23970, "cli-0002", "Open", 2, 3, 2],
	[23958, "cli-0002", "Open", 1, -11, 1],
	[23949, "cli-0002", "Closed", 2, -150, 2],
	[23930, "cli-0001", "Closed", 1, -100, 2],
	[23915, "cli-0042", "Open", 1, -30, 2],
	[23888, "cli-0044", "Open", 7, -200, 2, { ynDeleted: true }],
];

// Cases whose tickets are given to an agent company (sub-contract slice).
const OUTGOING = new Set([
	24229, 24218, 24206, 24201, 24184, 24166, 24160, 24153, 24147, 24135, 24130,
	24090, 24062, 24041, 24035, 24028, 24012, 23970,
]);

export const mockCases: Case[] = ROWS.map(
	([fn, client, status, crt, app, tty, extra], idx) => {
		const monthClient = [
			"cli-0036",
			"cli-0037",
			"cli-0038",
			"cli-0039",
		].indexOf(client);
		const openedAgo = Math.round((24240 - fn) * 0.8) + 2;
		const offenceAgo = openedAgo + 8 + (fn % 23);
		const opened = monthClient >= 0 ? inMonth(monthClient) : d(-openedAgo);
		const offenceAgoFinal = monthClient >= 0 ? 20 + monthClient : offenceAgo;
		const fee = [450, 600, 750, 900, 1200, 1800][fn % 6] ?? 600;
		const c: Case = {
			id: `case-${fn}`,
			FileNumber: fn,
			fkClientID: client,
			DateOpened: opened,
			fkInterviewerID: `usr-000${2 + (fn % 8)}`,
			Status: status,
			ynDeleted: false,
			TicketDate: d(-offenceAgoFinal),
			fkIconID: `icn-000${crt}`,
			fkCourtID: `crt-000${crt}`,
			fkOfficerID: `ofc-${String(1 + ((idx * 3) % 10)).padStart(4, "0")}`,
			ynAccident: fn % 11 === 0,
			ynCVOR: fn % 13 === 0,
			FilingForm: FORM[crt - 1],
			dtDateRetained: opened,
			ynProBono: false,
			Fee: fee,
			FeeTotal: round2(fee * 1.13),
			ynDisableCappedBilling: false,
			SubContractDirection: "none",
		};
		if (idx % 3 !== 1) c.DateFiled = d(-Math.max(1, openedAgo - 2));
		if (idx % 4 === 0) c.Notes = NOTES[idx % NOTES.length];
		if (idx % 5 === 0) c.FactsOfCase = FACTS[idx % FACTS.length];
		if (app !== null) {
			const appAgo = Math.max(app, -offenceAgoFinal + 1);
			c["1stApp"] = d(appAgo);
			c.Time = TIMES[idx % TIMES.length];
			c.Rm = ROOMS[idx % ROOMS.length];
			c.ynToAttend = idx % 3 !== 0;
			if (tty > 0) c.fkTicketTypeID = `tty-000${tty}`;
			if (idx % 4 === 1) c.fkAgentAppearingID = `agt-000${1 + (idx % 4)}`;
		}
		if (status === "Closed") {
			c.FileNumberClosed = 40_100 + (((240 - (fn % 240)) * 7) % 900);
			c.DateClosed = d(Math.min(-1, (app ?? -10) + 4));
		}
		if (extra) {
			// Keep an explicit `Fee: undefined` as "no CAP set": clear the total too.
			Object.assign(c, extra);
			if (c.Fee === undefined) c.FeeTotal = undefined;
			else if ("Fee" in extra) c.FeeTotal = round2(c.Fee * 1.13);
		}
		if (OUTGOING.has(fn) && c.SubContractDirection === "none")
			c.SubContractDirection = "outgoing";
		return c;
	},
);
