import type { Disclosure } from "./model/types";

const DAY = 86_400_000;
const d = (n: number) =>
	new Date(Date.now() + n * DAY).toISOString().slice(0, 10);
const dt = (n: number, time: string) => `${d(n)}T${time}`;

// Clients and cases are read from the cases mock (cli-, case-). Courts crt-0001..0008.
// Fax numbers follow BR-DISC-06: the court's Part1 / Part3 fax by the first ticket's part.
const FAX: Record<string, string> = {
	"1p3": "416-555-0231",
	"1": "416-555-0221",
	"2": "416-555-0321",
	"3": "416-555-0401",
	"4": "905-555-0521",
	"5": "905-555-0601",
	"6": "905-555-0701",
	"7": "905-555-0801",
	"8": "905-555-0901",
};
const fax = (key: string) => {
	const v = FAX[key] ?? "";
	return { FaxArea: v.slice(0, 3), FaxNum: v.slice(4) };
};
const staff = (n: number) => `usr-000${2 + (n % 8)}`;

// [no, client, case, fax key, sent days ago]. FULL requests already sent (one per FULL request of a case).
const SENT_FULL: [number, string, string, string, number][] = [
	[1, "cli-0001", "case-24117", "1p3", 12],
	[2, "cli-0039", "case-24229", "1", 11],
	[3, "cli-0037", "case-24218", "2", 12],
	[4, "cli-0036", "case-24211", "4", 12],
	[5, "cli-0035", "case-24206", "7", 12],
	[6, "cli-0034", "case-24201", "5", 12],
	[7, "cli-0033", "case-24196", "1", 12],
	[8, "cli-0032", "case-24190", "8", 12],
	[9, "cli-0030", "case-24179", "5", 12],
	[10, "cli-0028", "case-24166", "6", 12],
	[11, "cli-0026", "case-24160", "3", 12],
	[12, "cli-0025", "case-24153", "2", 12],
	[13, "cli-0024", "case-24147", "4", 12],
	[14, "cli-0022", "case-24135", "2", 12],
	[15, "cli-0021", "case-24130", "1", 12],
	[16, "cli-0019", "case-24111", "3", 12],
	[17, "cli-0017", "case-24098", "6", 12],
	[18, "cli-0016", "case-24090", "4", 12],
	[19, "cli-0014", "case-24077", "7", 12],
	[20, "cli-0013", "case-24070", "3", 12],
	[21, "cli-0012", "case-24062", "2", 12],
	[22, "cli-0009", "case-24041", "8", 12],
	[23, "cli-0008", "case-24035", "8", 12],
	[24, "cli-0007", "case-24028", "6", 12],
	[25, "cli-0005", "case-24012", "4", 12],
	[26, "cli-0004", "case-24004", "7", 12],
	[27, "cli-0003", "case-23987", "3", 12],
	[28, "cli-0002", "case-23970", "2", 12],
	[29, "cli-0002", "case-23958", "1", 12],
];

const rows: Disclosure[] = SENT_FULL.map(([n, client, cs, key, ago]) => ({
	id: `dsc-${String(n).padStart(4, "0")}`,
	fkClientID: client,
	fkTicketFileNumberID: cs,
	ynAdditional: false,
	...fax(key),
	DateRequested: d(-ago),
	DateCreated: dt(-(ago + 1), "09:00:00"),
	fkCreatedByUserID: staff(n),
	LastEditedAt: dt(-(ago + 1), "09:30:00"),
	ynDeleted: false,
}));

const row = (n: number, r: Omit<Disclosure, "id">): Disclosure => ({
	id: `dsc-${String(n).padStart(4, "0")}`,
	...r,
});

rows.push(
	// 30: unsent FULL, PDF is current -> "Mark as Sent" succeeds.
	row(30, {
		fkClientID: "cli-0033",
		fkTicketFileNumberID: "case-24196",
		ynAdditional: false,
		...fax("1"),
		DateCreated: dt(-3, "09:00:00"),
		fkCreatedByUserID: staff(30),
		LastEditedAt: dt(-3, "09:20:00"),
		ynDeleted: false,
	}),
	// 31: unsent FULL, no fax number and no PDF (MSG_DISC_E02, MSG_DISC_E04).
	row(31, {
		fkClientID: "cli-0031",
		fkTicketFileNumberID: "case-24184",
		ynAdditional: false,
		DateCreated: dt(-1, "11:00:00"),
		fkCreatedByUserID: staff(31),
		LastEditedAt: dt(-1, "11:00:00"),
		ynDeleted: false,
	}),
	// 32: unsent FULL edited after the PDF was generated (MSG_DISC_E04).
	row(32, {
		fkClientID: "cli-0038",
		fkTicketFileNumberID: "case-24224",
		ynAdditional: false,
		...fax("6"),
		DateCreated: dt(-5, "09:00:00"),
		fkCreatedByUserID: staff(32),
		LastEditedAt: dt(-2, "15:00:00"),
		ynDeleted: false,
	}),
	// 33: unsent FULL whose ticket got a disposition meanwhile (MSG_DISC_E05).
	row(33, {
		fkClientID: "cli-0019",
		fkTicketFileNumberID: "case-24111",
		ynAdditional: false,
		...fax("3"),
		DateCreated: dt(-6, "09:00:00"),
		fkCreatedByUserID: staff(33),
		LastEditedAt: dt(-6, "09:40:00"),
		ynDeleted: false,
	}),
	// 34: unsent FULL with tickets of different Part (MSG_DISC_W01), one already requested (MSG_DISC_W02), ticket data changed since the PDF (MSG_DISC_W03).
	row(34, {
		fkClientID: "cli-0005",
		fkTicketFileNumberID: "case-24012",
		ynAdditional: false,
		...fax("4"),
		DateCreated: dt(-4, "09:00:00"),
		fkCreatedByUserID: staff(34),
		LastEditedAt: dt(-4, "09:15:00"),
		ynDeleted: false,
	}),
	// 35: cancelled before sending.
	row(35, {
		fkClientID: "cli-0022",
		fkTicketFileNumberID: "case-24135",
		ynAdditional: false,
		...fax("2"),
		DateCreated: dt(-9, "09:00:00"),
		fkCreatedByUserID: staff(35),
		LastEditedAt: dt(-9, "09:10:00"),
		ynDeleted: true,
		DeleteReason:
			"Created by mistake; the client asked us to wait for the prosecutor.",
		fkDeletedByUserID: "usr-0002",
		DateDeleted: dt(-8, "13:05:00"),
	}),
	// 36: unsent Additional, PDF current -> "Mark as Sent" succeeds.
	row(36, {
		fkClientID: "cli-0008",
		fkTicketFileNumberID: "case-24035",
		ynAdditional: true,
		...fax("8"),
		AdditionalText:
			"The officer's notes of the investigation\nOfficer's notes, diagrams, reports, will say statements of all witnesses",
		DateCreated: dt(-2, "09:00:00"),
		fkCreatedByUserID: staff(36),
		LastEditedAt: dt(-2, "09:30:00"),
		ynDeleted: false,
	}),
	// 37: unsent Additional, no missing items listed and no PDF (MSG_DISC_E11).
	row(37, {
		fkClientID: "cli-0019",
		fkTicketFileNumberID: "case-24111",
		ynAdditional: true,
		...fax("3"),
		DateCreated: dt(-1, "10:00:00"),
		fkCreatedByUserID: staff(37),
		LastEditedAt: dt(-1, "10:00:00"),
		ynDeleted: false,
	}),
	// 38: sent Additional, waiting (shows in "Overdue disclosure" as Additional).
	row(38, {
		fkClientID: "cli-0032",
		fkTicketFileNumberID: "case-24190",
		ynAdditional: true,
		...fax("8"),
		AdditionalText: "Police occurrence report",
		DateRequested: d(-8),
		DateCreated: dt(-9, "09:00:00"),
		fkCreatedByUserID: staff(38),
		LastEditedAt: dt(-9, "09:20:00"),
		ynDeleted: false,
	}),
	// 39: sent Additional, received.
	row(39, {
		fkClientID: "cli-0017",
		fkTicketFileNumberID: "case-24098",
		ynAdditional: true,
		...fax("6"),
		AdditionalText: "Video or audio recording of the stop",
		DateRequested: d(-9),
		DateCreated: dt(-10, "09:00:00"),
		fkCreatedByUserID: staff(39),
		LastEditedAt: dt(-10, "09:20:00"),
		ynDeleted: false,
	}),
	// 40: sent Additional, received and reviewed.
	row(40, {
		fkClientID: "cli-0019",
		fkTicketFileNumberID: "case-24111",
		ynAdditional: true,
		...fax("3"),
		AdditionalText: "The officer's notes of the investigation",
		DateRequested: d(-10),
		DateCreated: dt(-11, "09:00:00"),
		fkCreatedByUserID: staff(40),
		LastEditedAt: dt(-11, "09:20:00"),
		ynDeleted: false,
	}),
);

export const mockDisclosures: Disclosure[] = rows;
