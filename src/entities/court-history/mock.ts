import type { CourtHistory } from "./model/types";

const DAY = 86_400_000;
const d = (n: number) =>
	new Date(Date.now() + n * DAY).toISOString().slice(0, 10);

// Ids: tty-0001 ER / tty-0002 F/A / tty-0003 S/D (firm-setup); agt-000k (Agent) is guessed.
const TIMES = ["09:00", "10:30", "13:30", "14:00"];
const ROOMS = ["4A", "312", "B12", "201"];
const REASONS = [
	"Adjourned at the request of the prosecutor: disclosure not ready.",
	"Adjourned: officer unavailable.",
	"Adjourned to allow the client to retain us.",
	"Set date to trial; client attended with the paralegal.",
	"Court closed due to weather.",
];

// [FileNumber, current court date (days from today), number of earlier dates]
const CASES: [number, number, number][] = [
	[24117, 4, 2],
	[24190, -3, 1],
	[24171, -20, 2],
	[24166, 11, 1],
	[24153, -9, 1],
	[24141, -35, 2],
	[24135, 7, 1],
	[24111, -14, 2],
	[24104, -60, 2],
	[24098, 33, 1],
	[24083, -48, 3],
	[24070, -6, 1],
	[24055, -75, 2],
	[24035, -2, 1],
	[23996, -120, 2],
	[23987, 25, 1],
	[23970, 3, 2],
	[23958, -11, 1],
	[23949, -150, 2],
	[23930, -100, 2],
];

const rows: CourtHistory[] = [];
let seq = 0;
for (const [fn, app, count] of CASES) {
	const openedAgo = Math.round((24240 - fn) * 0.8) + 2;
	for (let i = 0; i < count; i++) {
		seq += 1;
		const ago = Math.min(
			openedAgo - 1,
			Math.max(-app, 0) + 10 + 14 * (count - 1 - i),
		);
		const k = fn + i;
		rows.push({
			id: `crh-${String(seq).padStart(4, "0")}`,
			fkTicketFileNumberID: `case-${fn}`,
			CourtDate: d(-ago),
			Time: TIMES[k % TIMES.length],
			Room: ROOMS[k % ROOMS.length],
			Type: `tty-000${1 + (k % 3)}`,
			ynClientAttend: k % 3 !== 0,
			...(k % 4 === 1 ? { fkAgentAppearingID: `agt-000${1 + (k % 4)}` } : {}),
			NOTES: REASONS[k % REASONS.length],
		});
	}
}

export const mockCourtHistories: CourtHistory[] = rows;
