import type { Ticket, TicketTicketPart } from "./model/types";

const DAY = 86_400_000;
const d = (n: number) =>
	new Date(Date.now() + n * DAY).toISOString().slice(0, 10);
/** A day of the current calendar month, never in the future (k = 0 is today). */
const inMonth = (k: number) => d(-(k % new Date().getDate()));

// Ids of firm-setup lookups: off-0001..0003, osc-0001..0010 (osc-0001 = speeding), owd-0001..0020 (owd-(2k-1), owd-(2k) of osc-000k),
// dsp-0001..0007 in the order of CAT-DISPOSITION-CODE (guilty-at-trial, sia, guilty-plea, not-retained, no-go, cnf, motion),
// tax-0001 HST 13%, agc-0001..0005. Guessed: src-000k (Source).
const pad = (n: number) => String(n).padStart(4, "0");
const OFFICE_OF_COURT = [1, 1, 1, 2, 1, 3, 2, 2];

/** CAT-TICKETPART-CODE hint of BR-CASE-04. */
function partOf(pot: string): TicketTicketPart {
	const s = pot.replace(/\s/g, "");
	const isDigit = (c: string) => /\d/.test(c);
	const first = s.charAt(0);
	const second = s.charAt(1);
	if (s.length < 8) return "part3";
	if (!isDigit(first) && !isDigit(second)) return "part3";
	if (/^\d+$/.test(s)) return "part1";
	if (s.length > 8 && !(!isDigit(first) && /^\d{7}$/.test(s.slice(-7))))
		return "part3";
	return "part1";
}

/** Victim Fine Surcharge for a fine (stand-in of the SurchargeCalc steps). */
function surcharge(fine: number): number {
	const steps: [number, number][] = [
		[50, 10],
		[75, 15],
		[100, 20],
		[150, 25],
		[200, 35],
		[250, 50],
		[300, 60],
		[350, 70],
		[400, 80],
		[450, 90],
		[500, 100],
	];
	for (const [upTo, amount] of steps) if (fine <= upTo) return amount;
	return 100 + Math.ceil((fine - 500) / 100) * 20;
}

// [FileNumber, client, court (1-8), status, 1st appearance (days from today), number of tickets, tickets soft-deleted ("all" | indexes)]
type Row = [
	number,
	string,
	number,
	"Open" | "Closed",
	number | null,
	number,
	(number[] | "all")?,
];

const ROWS: Row[] = [
	[24117, "cli-0001", 1, "Open", 4, 2],
	[24240, "cli-0043", 6, "Open", 21, 1],
	[24229, "cli-0039", 1, "Open", 12, 2],
	[24224, "cli-0038", 6, "Open", 5, 1],
	[24218, "cli-0037", 2, "Open", 30, 1],
	[24211, "cli-0036", 4, "Open", 2, 2],
	[24206, "cli-0035", 7, "Open", 9, 1],
	[24201, "cli-0034", 5, "Open", 45, 1],
	[24196, "cli-0033", 1, "Open", 6, 2],
	[24190, "cli-0032", 8, "Open", -3, 2],
	[24184, "cli-0031", 7, "Open", 16, 1],
	[24179, "cli-0030", 5, "Open", 1, 1],
	[24171, "cli-0029", 3, "Closed", -20, 2],
	[24166, "cli-0028", 6, "Open", 11, 1],
	[24160, "cli-0026", 3, "Open", 3, 2],
	[24153, "cli-0025", 2, "Open", -9, 2, [1]],
	[24147, "cli-0024", 4, "Open", 27, 1],
	[24141, "cli-0023", 3, "Closed", -35, 2],
	[24135, "cli-0022", 2, "Open", 7, 2],
	[24130, "cli-0021", 1, "Open", 19, 1],
	[24124, "cli-0020", 7, "Open", null, 1],
	[24111, "cli-0019", 3, "Open", -14, 3],
	[24104, "cli-0018", 8, "Closed", -60, 2],
	[24098, "cli-0017", 6, "Open", 33, 2],
	[24090, "cli-0016", 4, "Open", 14, 1],
	[24083, "cli-0015", 4, "Closed", -48, 3, [2]],
	[24077, "cli-0014", 7, "Open", 5, 2],
	[24070, "cli-0013", 3, "Open", -6, 2],
	[24062, "cli-0012", 2, "Open", 23, 1],
	[24055, "cli-0011", 1, "Closed", -75, 2],
	[24048, "cli-0010", 5, "Open", 8, 1],
	[24041, "cli-0009", 8, "Open", 37, 1],
	[24035, "cli-0008", 8, "Open", -2, 3],
	[24028, "cli-0007", 6, "Open", 13, 2],
	[24012, "cli-0005", 4, "Open", 18, 2],
	[24004, "cli-0004", 7, "Open", 10, 2],
	[23996, "cli-0004", 1, "Closed", -120, 2],
	[23987, "cli-0003", 3, "Open", 25, 2],
	[23979, "cli-0003", 3, "Closed", -90, 1],
	[23970, "cli-0002", 2, "Open", 3, 3],
	[23958, "cli-0002", 1, "Open", -11, 2],
	[23949, "cli-0002", 2, "Closed", -150, 2],
	[23930, "cli-0001", 1, "Closed", -100, 2],
	[23915, "cli-0042", 1, "Open", -30, 2, "all"],
	[23888, "cli-0044", 7, "Open", -200, 2, "all"],
];

const PART_OVERRIDE: Record<string, TicketTicketPart> = {
	"24055-1": "appeal",
	"23949-1": "mto",
	"24153-0": "reopening",
	"24171-1": "other",
};
const DISP_CYCLE = [3, 2, 4, 6, 1, 5, 3, 7, 2, 3];
const FINES = [95, 150, 225, 310, 180, 400, 130, 275];
const NOTES = [
	"Client confirmed the ticket details by phone.",
	"Photo of the signage requested from the client.",
	"Officer notes requested with disclosure.",
	"Client may be eligible for a reduction to a lesser offence.",
];

const rows: Ticket[] = [];
const perClient = new Map<string, number>();
let seq = 0;

for (const [fn, client, crt, status, app, n, deleted] of ROWS) {
	const monthClient = ["cli-0036", "cli-0037", "cli-0038", "cli-0039"].indexOf(
		client,
	);
	const openedAgo = Math.round((24240 - fn) * 0.8) + 2;
	for (let j = 0; j < n; j++) {
		seq += 1;
		const k = fn + j * 7;
		const gen = k % 3;
		const pot =
			gen === 0
				? `${"PAC"[k % 3]}${25 + (k % 2)}-${String(((fn * 7919 + j * 104_729) % 900_000) + 100_000)}`
				: gen === 1
					? String(((fn * 104_729 + j * 7919) % 90_000_000) + 10_000_000)
					: `${"ABCDEFGHJK"[k % 10]}${String(((fn * 7919 + j * 13_007) % 9_000_000) + 1_000_000)}`;
		const potFinal =
			fn === 24117 ? (["P26-481733", "P26-481734"][j] ?? pot) : pot;
		const customer = (perClient.get(client) ?? 0) + 1;
		perClient.set(client, customer);
		const osc = fn === 24117 && j === 0 ? 1 : 1 + ((fn + j) % 10);
		const wording = 2 * (osc - 1) + 1 + ((fn + j) % 2);
		const intakeAgo = Math.max(0, openedAgo - j * 3);
		const t: Ticket = {
			id: `tkt-${pad(seq)}`,
			fkClientID: client,
			fkTicketFileNumberID: `case-${fn}`,
			CustomerTicketNumber: customer,
			POT: potFinal,
			TicketPart: PART_OVERRIDE[`${fn}-${j}`] ?? partOf(potFinal),
			fkOfficeLocationID: `off-000${OFFICE_OF_COURT[crt - 1]}`,
			fkSourceID: `src-000${1 + (fn % 6)}`,
			Intake: monthClient >= 0 ? inMonth(monthClient) : d(-intakeAgo),
			ynDeleted:
				deleted === "all" || (Array.isArray(deleted) && deleted.includes(j)),
			fkOffenseSectionID: `osc-${pad(osc)}`,
			fkOffenseWordingID: `owd-${pad(wording)}`,
			fkTaxRateID: "tax-0001",
		};
		if (osc === 1) {
			t.SpeedingGoing = String(70 + (fn % 40));
			t.SpeedingInA = ["50", "60", "80"][fn % 3];
		}
		if (j === 1 && fn % 2 === 0) t.Notes = NOTES[fn % NOTES.length];
		if (fn % 5 === 0 && j === 0)
			t.Updates = "Client called to confirm the court date.";

		// Disposition: closed cases always, past court dates in half of the cases, "motion" on a few upcoming ones.
		let disp = 0;
		if (status === "Closed")
			disp = DISP_CYCLE[(k + j) % DISP_CYCLE.length] ?? 3;
		else if (app !== null && app < 0 && (fn + j) % 2 === 0)
			disp = DISP_CYCLE[k % DISP_CYCLE.length] ?? 3;
		else if (app !== null && app > 0 && fn % 17 === 0) disp = 7;
		if (deleted === "all") disp = 0;
		if (disp > 0) {
			t.Disposition = `dsp-${pad(disp)}`;
			t.DateDispositionEntered = d(Math.min(-1, (app ?? -10) + 1));
			if (disp === 4) t.DispositionNotes = "Client decided not to proceed.";
			if (disp === 1 || disp === 2 || disp === 3) {
				const gOsc = disp === 3 ? (osc % 10) + 1 : osc;
				t.fkGuiltyOffenseSectionID = `osc-${pad(gOsc)}`;
				t.fkGuiltyOffenseWordingID = `owd-${pad(2 * (gOsc - 1) + 1)}`;
				if (gOsc === 1 && disp !== 3) {
					t.GuiltySpeedingGoing = t.SpeedingGoing;
					t.GuiltySpeedingInA = t.SpeedingInA;
				}
				const set = FINES[k % FINES.length] ?? 150;
				const he = disp === 3 ? Math.round(set * 0.7) : set;
				t.SetFine = set;
				t.HePays = he;
				t.VictimFineSurcharge = surcharge(he);
				t.Terms = "30";
				const pay = k % 4;
				if (pay === 0) {
					t.WePay = he + surcharge(he);
					t.DateFinePaid = d(-5);
				} else if (pay === 1) t.WePay = he + surcharge(he); // fine to pay (no paid date)
				if (fn === 24153 && j === 0) t.DateFinePaid = d(6); // paid date in the future -> MSG_CASE_W11
			}
			if (disp === 1 && j === 0) t.fkProbationID = "prb-0001";
		}

		// Disclosure of the FULL request (written by the disclosure module): four dates in four states.
		if (deleted !== "all" && status === "Open") {
			const st = (fn + j) % 4;
			if (st >= 1) {
				t.ynDisclosureRequested = true;
				t.DateDisclosureRequested = d(-Math.min(openedAgo, 12));
			}
			if (st >= 2) t.DateDisclosureReceived = d(-6);
			if (st === 3) {
				t.DateDisclosureReady = d(-5);
				t.DateDisclosureReviewed = d(-3);
			}
		}
		if ((fn + j) % 5 === 0 && status === "Open") t.AutoDisc = true;

		// Outgoing sub-contract case: both tickets given to an agent company with a referral fee.
		if (fn === 24077) {
			t.fkAgentID = "agc-0003";
			t.ReferralAmountToPay = j === 0 ? 120 : 95;
		}
		if (fn === 23970 && j === 1) t.fkAgentID = "agc-0001"; // agent chosen, no referral fee yet
		rows.push(t);
	}
}

// Overrides written by the disclosure and sub-contract slices, keyed by ticket id.
const n = (id: number) => `tkt-${pad(id)}`;
const DISCLOSURE_OF: [string, number[]][] = [
	["dsc-0001", [1, 2]],
	["dsc-0002", [4, 5]],
	["dsc-0003", [7]],
	["dsc-0004", [8]],
	["dsc-0005", [10]],
	["dsc-0006", [11]],
	["dsc-0007", [13]],
	["dsc-0008", [14, 15]],
	["dsc-0009", [17]],
	["dsc-0010", [20]],
	["dsc-0011", [22]],
	["dsc-0012", [23, 24]],
	["dsc-0013", [25]],
	["dsc-0014", [28]],
	["dsc-0015", [30]],
	["dsc-0016", [32, 34]],
	["dsc-0017", [37, 38]],
	["dsc-0018", [39]],
	["dsc-0019", [43, 44]],
	["dsc-0020", [45, 46]],
	["dsc-0021", [47]],
	["dsc-0022", [51]],
	["dsc-0023", [52, 54]],
	["dsc-0024", [56]],
	["dsc-0025", [58]],
	["dsc-0027", [63]],
	["dsc-0028", [66, 67]],
	["dsc-0029", [69, 70]],
];
// [ticket, agent, referral fee]
const SUB_CONTRACT: [number, string, number][] = [
	[4, "agc-0002", 100],
	[7, "agc-0001", 150],
	[10, "agc-0002", 100],
	[11, "agc-0001", 120],
	[16, "agc-0004", 90],
	[20, "agc-0001", 130],
	[22, "agc-0003", 95],
	[24, "agc-0004", 80],
	[25, "agc-0002", 90],
	[28, "agc-0004", 70],
	[30, "agc-0003", 85],
	[39, "agc-0001", 105],
	[47, "agc-0002", 140],
	[51, "agc-0004", 110],
	[54, "agc-0002", 80],
	[56, "agc-0001", 75],
	[58, "agc-0003", 60],
];
const byId = new Map(rows.map((t) => [t.id, t]));
const ticketOf = (id: number) => {
	const t = byId.get(n(id));
	if (!t) throw new Error(`ticket mock: ${n(id)} missing`);
	return t;
};
for (const [dsc, ids] of DISCLOSURE_OF)
	for (const id of ids) ticketOf(id).fkDisclosureID = dsc;
// dsc-0026: its line for tkt-0060 was cancelled by the disposition (BR-DISC-20).
const t60 = ticketOf(60);
t60.ynDisclosureRequested = undefined;
t60.DateDisclosureRequested = undefined;
// "Ready for Pickup" tickets (REQ-DISC-14): Ready set, not yet Received or Reviewed.
for (const id of [8, 17, 25, 28, 46, 70]) {
	const t = ticketOf(id);
	t.DateDisclosureReady = d(-5);
	t.DateDisclosureReceived = undefined;
	t.DateDisclosureReviewed = undefined;
}
// VAL-DISC-05: Ready is not after Received.
for (const id of [15, 32, 38, 52, 63, 67])
	ticketOf(id).DateDisclosureReady = d(-7);
for (const [id, agent, fee] of SUB_CONTRACT) {
	const t = ticketOf(id);
	t.fkAgentID = agent;
	t.ReferralAmountToPay = fee;
}
ticketOf(50).ReferralAmountToPay = 60; // no agent: the "Unassigned" group of the fee report

export const mockTickets: Ticket[] = rows;
