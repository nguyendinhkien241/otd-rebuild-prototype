import type { CaseTask } from "./model/types";

const DAY = 86_400_000;
const d = (n: number) =>
	new Date(Date.now() + n * DAY).toISOString().slice(0, 10);

// Users (usr-0001 = default signed-in admin, usr-0011 = deactivated user, EC-TSK-03). Tickets: tkt-0001, tkt-0002 belong to case-24117;
// tkt-0024, tkt-0042, tkt-0075 ... tkt-0078 are soft-deleted tickets (their tasks are hidden, BR-TSK-11).
// Tasks that already have an automatic fee in billing (reopened tasks, MSG_TSK_E08): tsk-0041, tsk-0042.
type Open = {
	kind: "open";
	due: number; // days from today (negative = overdue)
	to?: string;
	time?: string;
	notes?: string;
	deleted?: boolean;
	reopenedBy?: string; // reopened task: keeps the user who completed it before
};
type Done = {
	kind: "done";
	ago: number; // completed days ago
	by: string;
	to?: string;
	notes?: string;
	history?: boolean;
};
type Row = [string, string, Open | Done];

const open = (due: number, to?: string, rest: Partial<Open> = {}): Open => ({
	kind: "open",
	due,
	...(to ? { to } : {}),
	...rest,
});
const done = (ago: number, by: string, rest: Partial<Done> = {}): Done => ({
	kind: "done",
	ago,
	by,
	...rest,
});

const ROWS: Row[] = [
	// case-24117 (tkt-0001, tkt-0002)
	[
		"tkt-0001",
		"Request disclosure",
		done(9, "usr-0002", { to: "usr-0002", history: true }),
	],
	["tkt-0001", "File notice of intention to appear", open(2, "usr-0001")],
	["tkt-0001", "Prepare Form 3", open(1, "usr-0002")],
	[
		"tkt-0002",
		"Request disclosure",
		done(9, "usr-0002", { to: "usr-0002", history: true }),
	],
	["tkt-0002", "Review disclosure package", open(3, "usr-0001")],
	// Open tasks of the default user (usr-0001): overdue, due today, later
	["tkt-0007", "Call client re: trial date", open(-2, "usr-0001")],
	["tkt-0010", "Prepare Form 3", open(0, "usr-0001")],
	["tkt-0016", "Request disclosure", open(0, "usr-0001", { time: "14:30" })],
	["tkt-0020", "Send introduction letter", open(-5, "usr-0001")],
	["tkt-0030", "Prepare trial brief", open(10, "usr-0001")],
	[
		"tkt-0050",
		"Prepare appeal materials",
		open(6, "usr-0001", { notes: "Waiting for the signed statement." }),
	],
	// usr-0002 Karen Whitfield
	["tkt-0004", "Request disclosure", open(-1, "usr-0002")],
	["tkt-0005", "Send introduction letter", open(0, "usr-0002")],
	["tkt-0008", "File notice of intention to appear", open(4, "usr-0002")],
	[
		"tkt-0012",
		"Call client re: trial date",
		open(-3, "usr-0002", { notes: "Client did not answer, left a message." }),
	],
	// usr-0003 .. usr-0009
	["tkt-0013", "Review disclosure package", open(5, "usr-0003")],
	["tkt-0021", "Prepare Form 3", open(-4, "usr-0003")],
	["tkt-0025", "Request interpreter", open(8, "usr-0006")],
	["tkt-0026", "Prepare trial brief", open(12, "usr-0005")],
	["tkt-0033", "Review disclosure package", open(2, "usr-0004")],
	["tkt-0035", "Call client re: trial date", open(-9, "usr-0007")],
	["tkt-0040", "Send introduction letter", open(1, "usr-0008")],
	["tkt-0045", "Confirm payment plan", open(15, "usr-0007")],
	["tkt-0048", "Request disclosure", open(7, "usr-0009")],
	["tkt-0052", "File motion to extend", open(3, "usr-0003")],
	["tkt-0055", "Prepare Form 3", open(9, "usr-0004")],
	["tkt-0059", "Prepare appeal materials", open(11, "usr-0005")],
	["tkt-0061", "Obtain officer notes", open(-6, "usr-0006")],
	// Tasks of the deactivated user usr-0011 (EC-TSK-03)
	["tkt-0028", "Follow up with prosecutor", open(-2, "usr-0011")],
	["tkt-0032", "Review disclosure package", open(4, "usr-0011")],
	["tkt-0043", "Prepare Form 3", open(-7, "usr-0011")],
	// Unassigned tasks (show to every user in the reminder list); the second has free text (MSG_TSK_W01)
	["tkt-0039", "Call client re: trial date", open(1)],
	["tkt-0047", "Check the photos of the parking signs", open(0)],
	// Completed tasks
	[
		"tkt-0003",
		"Request disclosure",
		done(15, "usr-0002", { to: "usr-0002", history: true }),
	],
	[
		"tkt-0003",
		"Send introduction letter",
		done(20, "usr-0002", { to: "usr-0002" }),
	],
	[
		"tkt-0006",
		"Request disclosure",
		done(8, "usr-0003", { to: "usr-0003", history: true }),
	],
	[
		"tkt-0009",
		"Review disclosure package",
		done(6, "usr-0003", { to: "usr-0003", notes: "Officer notes missing." }),
	],
	[
		"tkt-0018",
		"File motion to extend",
		done(55, "usr-0008", { to: "usr-0003", history: true }),
	],
	[
		"tkt-0026",
		"Request disclosure",
		done(58, "usr-0007", { to: "usr-0007", history: true }),
	],
	["tkt-0035", "Request disclosure", done(80, "usr-0006", { to: "usr-0006" })],
	// Reopened tasks (Open again, the fee created at the first completion is still in billing)
	[
		"tkt-0006",
		"Prepare Form 3",
		open(2, "usr-0004", {
			reopenedBy: "usr-0004",
			notes: "Reopened to correct the court.",
		}),
	],
	[
		"tkt-0010",
		"File notice of intention to appear",
		open(5, "usr-0002", { reopenedBy: "usr-0002" }),
	],
	[
		"tkt-0048",
		"Prepare appeal materials",
		done(100, "usr-0001", { to: "usr-0001", history: true }),
	],
	[
		"tkt-0059",
		"Send introduction letter",
		done(30, "usr-0005", { to: "usr-0005" }),
	],
	[
		"tkt-0061",
		"Request disclosure",
		done(125, "usr-0002", { to: "usr-0002", history: true }),
	],
	["tkt-0066", "Request disclosure", done(10, "usr-0003", { to: "usr-0003" })],
	["tkt-0066", "Review disclosure package", open(3, "usr-0001")],
	["tkt-0069", "Request disclosure", done(140, "usr-0002", { to: "usr-0002" })],
	["tkt-0073", "Request disclosure", done(110, "usr-0001", { to: "usr-0001" })],
	[
		"tkt-0073",
		"Confirm payment plan",
		done(92, "usr-0007", { to: "usr-0007", notes: "Plan confirmed by phone." }),
	],
	["tkt-0014", "Request disclosure", done(38, "usr-0003", { to: "usr-0003" })],
	["tkt-0014", "Call client re: trial date", open(-1, "usr-0003")],
	[
		"tkt-0070",
		"Review disclosure package",
		done(7, "usr-0004", { to: "usr-0004", notes: "Ready for the trial." }),
	],
	// Soft-deleted tasks (Open when deleted)
	[
		"tkt-0051",
		"Send introduction letter",
		open(3, "usr-0008", { deleted: true }),
	],
	[
		"tkt-0056",
		"Check the photos of the parking signs",
		open(-8, undefined, { deleted: true }),
	],
	// Tasks of deleted tickets: hidden everywhere
	["tkt-0024", "Request disclosure", open(2, "usr-0002")],
	["tkt-0042", "Call client re: trial date", open(-3, "usr-0003")],
	["tkt-0075", "Request disclosure", done(220, "usr-0002", { to: "usr-0002" })],
	[
		"tkt-0077",
		"Send introduction letter",
		done(240, "usr-0003", { to: "usr-0003" }),
	],
];

export const mockCaseTasks: CaseTask[] = ROWS.map(([ticket, text, s], i) => {
	const base = {
		id: `tsk-${String(i + 1).padStart(4, "0")}`,
		fkTicketID: ticket,
		TaskDescription: text,
		ynDeleted: false,
	};
	if (s.kind === "open") {
		const due = d(s.due);
		return {
			...base,
			DateEntered: d(Math.min(s.due, 0) - 5 - (i % 6)),
			DateDue: due,
			TimeDue: s.time ?? "09:00",
			ReminderDate: due,
			...(s.to ? { fkUserToID: s.to } : {}),
			...(s.reopenedBy ? { fkUserID: s.reopenedBy } : {}),
			...(s.notes ? { CaseNotes: s.notes } : {}),
			ynShowOnCaseHistory: false,
			ynDeleted: s.deleted ?? false,
		};
	}
	return {
		...base,
		DateEntered: d(-(s.ago + 3 + (i % 5))),
		DateDue: d(-(s.ago + (i % 3))),
		TimeDue: "09:00",
		ReminderDate: d(-(s.ago + (i % 3))),
		DateCompleted: d(-s.ago),
		TimeCompleted: `${String(9 + (i % 8)).padStart(2, "0")}:${String((i * 11) % 60).padStart(2, "0")}`,
		fkUserID: s.by,
		...(s.to ? { fkUserToID: s.to } : {}),
		...(s.notes ? { CaseNotes: s.notes } : {}),
		ynShowOnCaseHistory: s.history ?? false,
	};
});
