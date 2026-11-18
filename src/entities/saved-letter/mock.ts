import type { SavedLetter } from "./model/types";

const DAY = 86_400_000;
const d = (n: number) =>
	new Date(Date.now() + n * DAY).toISOString().slice(0, 10);

// ReportType uses the names of the client letters DOC-CASE-01 ... DOC-CASE-22 (same values as LetterTemplate.ReportType).
// [ticket, client, days ago, time, letter type, body, user]
type Row = [string, string, number, string, string, string, string];

const ROWS: Row[] = [
	[
		"tkt-0001",
		"cli-0001",
		12,
		"10:20:00",
		"Introduction",
		"Dear Ms. Raman,\n\nThank you for retaining Ontario Traffic Defence. We have received your ticket and will request disclosure from the prosecutor.",
		"usr-0002",
	],
	[
		"tkt-0002",
		"cli-0001",
		12,
		"10:21:00",
		"Introduction",
		"Dear Ms. Raman,\n\nThank you for retaining Ontario Traffic Defence. We have received your ticket and will request disclosure from the prosecutor.",
		"usr-0002",
	],
	[
		"tkt-0001",
		"cli-0001",
		3,
		"15:02:10",
		"Signed With Court Date",
		"Dear Ms. Raman,\n\nYour first appearance is set. Please be at the courthouse 30 minutes before the time shown on the notice.",
		"usr-0001",
	],
	[
		"tkt-0014",
		"cli-0032",
		4,
		"09:30:00",
		"Lost Contact",
		"Dear Mr. Robinson,\n\nWe have tried to reach you several times about your court date. Please call our office within 14 days.",
		"usr-0003",
	],
	[
		"tkt-0018",
		"cli-0029",
		40,
		"11:15:45",
		"Disposition",
		"Dear Mr. Alvarez,\n\nYour ticket was resolved with a reduced charge. The fine is to be paid within 30 days.",
		"usr-0004",
	],
	[
		"tkt-0026",
		"cli-0023",
		52,
		"13:40:00",
		"Disposition",
		"Dear Mr. Kowalski,\n\nYour matter was heard on the trial date and a conviction was entered. The fine is to be paid within 30 days.",
		"usr-0005",
	],
	[
		"tkt-0035",
		"cli-0018",
		70,
		"16:05:00",
		"Balance Owing",
		"Dear Ms. Tanaka,\n\nOur records show a balance owing on your file. Please contact us to arrange payment.",
		"usr-0006",
	],
	[
		"tkt-0045",
		"cli-0013",
		9,
		"14:12:30",
		"Payment Plan",
		"Dear Mr. Volkov,\n\nThis confirms the payment plan agreed with our office: four equal monthly payments.",
		"usr-0007",
	],
	[
		"tkt-0061",
		"cli-0004",
		118,
		"10:00:00",
		"Fine Extension",
		"Dear Mr. Tremblay,\n\nWe have asked the court for more time to pay your fine and will let you know the result.",
		"usr-0002",
	],
	[
		"tkt-0066",
		"cli-0002",
		5,
		"09:45:00",
		"Missing Documents",
		"Dear Mr. Okonkwo,\n\nTo continue with your file we need a copy of your driver's licence and proof of insurance.",
		"usr-0003",
	],
	[
		"tkt-0073",
		"cli-0001",
		96,
		"12:30:00",
		"Disposition",
		"Dear Ms. Raman,\n\nYour ticket was withdrawn by the prosecutor. No further action is needed.",
		"usr-0001",
	],
	[
		"tkt-0048",
		"cli-0011",
		72,
		"17:10:00",
		"Non-Engagement",
		"Dear Mr. Mensah,\n\nWe are unable to act for you on this ticket because the appeal period has passed.",
		"usr-0008",
	],
];

export const mockSavedLetters: SavedLetter[] = ROWS.map(
	([ticket, client, ago, time, type, body, user], i) => ({
		id: `slt-${String(i + 1).padStart(4, "0")}`,
		fkTicketID: ticket,
		fkClientID: client,
		DateTimeStamp: `${d(-ago)}T${time}`,
		ReportType: type,
		LetterBody: body,
		fkUserID: user,
	}),
);
