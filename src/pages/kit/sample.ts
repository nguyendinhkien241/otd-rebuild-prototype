/** Demo data of /_kit only (not a mock of any entity; modules use src/entities/<x>). */

export const KIT_TODAY = "2026-11-18";

export type KitStatus = "Open" | "Closed";

export interface KitRecord {
	id: string;
	fileNumber: string;
	client: string;
	status: KitStatus;
	court: string;
	nextCourtDate: string | null;
	totalFee: number | null;
	balanceOwing: number;
}

const CLIENTS = [
	"Priya Raman",
	"Jean-Luc Tremblay",
	"Kwame Mensah",
	"Yuki Tanaka",
	"Benjamin Cohen",
	"Sofia Marchetti",
	"Daniel O'Connor",
	"Amara Okafor",
];
const COURTS = [
	"Toronto Old City Hall",
	"Oshawa Courthouse",
	"North York Courthouse",
	"Mississauga Provincial Offences Court",
	"Newmarket Courthouse",
	"Scarborough Courthouse",
];
const DATES = [
	"2026-11-24",
	"2026-11-12",
	"2026-12-01",
	"2026-11-16",
	"2026-12-08",
	null,
	"2026-11-28",
	"2026-12-15",
	"2026-11-09",
];
const FEES = [1356, 678, 1017, 508.5, 2034, null, 847.5, 1243];
const OWING = [428.5, 0, 113, 680.5, 0, 452, 0, 1017, 339];

export const KIT_RECORDS: KitRecord[] = Array.from({ length: 32 }, (_, i) => {
	const status: KitStatus = i % 5 === 3 ? "Closed" : "Open";
	return {
		id: `kit-${String(i + 1).padStart(4, "0")}`,
		fileNumber: String(24237 - i * 4),
		client: CLIENTS[i % CLIENTS.length] ?? "",
		status,
		court: COURTS[i % COURTS.length] ?? "",
		nextCourtDate:
			status === "Closed" ? null : (DATES[i % DATES.length] ?? null),
		totalFee: FEES[i % FEES.length] ?? null,
		balanceOwing: OWING[i % OWING.length] ?? 0,
	};
});

export function isOverdue(date: string | null): boolean {
	return Boolean(date && date < KIT_TODAY);
}

export interface KitTicket {
	id: string;
	pot: string;
	part: string;
	section: string;
	wording: string;
	disposition: string;
}

export const KIT_TICKETS: KitTicket[] = [
	{
		id: "t1",
		pot: "P26-481733",
		part: "Part 1",
		section: "HTA s.128",
		wording: "Speeding, 30 km/h over the limit (110 km/h in an 80 km/h zone)",
		disposition: "",
	},
	{
		id: "t2",
		pot: "P26-481734",
		part: "Part 3",
		section: "HTA s.78.1",
		wording:
			"Drive motor vehicle while holding or using a hand-held wireless communication device",
		disposition: "",
	},
];

export interface KitCourtDate {
	id: string;
	date: string;
	time: string;
	room: string;
	type: string;
}

export const KIT_COURT_DATES: KitCourtDate[] = [
	{
		id: "c1",
		date: "2026-11-24",
		time: "09:00",
		room: "4A",
		type: "First Appearance",
	},
	{
		id: "c2",
		date: "2026-10-27",
		time: "13:30",
		room: "2C",
		type: "Early Resolution",
	},
	{ id: "c3", date: "2026-10-06", time: "09:00", room: "4A", type: "Trial" },
];

export interface KitTask {
	id: string;
	title: string;
	due: string;
	assignee: string;
	done: boolean;
}

export const KIT_TASKS: KitTask[] = [
	{
		id: "k1",
		title: "Request disclosure",
		due: "2026-11-12",
		assignee: "Karen Whitfield",
		done: false,
	},
	{
		id: "k2",
		title: "Call client before court date",
		due: "2026-11-23",
		assignee: "Paolo Ricci",
		done: false,
	},
];

export const OFFICES = [
	{ id: "off-1", label: "Toronto Downtown" },
	{ id: "off-2", label: "Scarborough" },
	{ id: "off-3", label: "Mississauga" },
];

export const COURT_OPTIONS = COURTS.map((c, i) => ({
	id: `court-${i + 1}`,
	label: c,
}));

export const STAFF = [
	{ id: "usr-0001", label: "Paolo Ricci" },
	{ id: "usr-0002", label: "Karen Whitfield" },
	{ id: "usr-0003", label: "Hassan Chen" },
];

export const CLIENT_OPTIONS = CLIENTS.map((c, i) => ({
	id: `cli-${i + 1}`,
	label: c,
}));
