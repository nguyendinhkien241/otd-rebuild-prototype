import type { DisclosureSend } from "./model/types";

const DAY = 86_400_000;
const d = (n: number) =>
	new Date(Date.now() + n * DAY).toISOString().slice(0, 10);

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
// Court email by part (BR-DISC-30) for the requests sent by email.
const EMAIL: Record<number, string> = {
	1: "part3.toronto@court.example",
	2: "part1.toronto@court.example",
	11: "part1.northyork@court.example",
	20: "part1.northyork@court.example",
};
// [disclosure no, fax key, pdf no, days ago, tickets]
const SENDS: [number, string, number, number, number[]][] = [
	[1, "1p3", 2, 12, [1, 2]],
	[2, "1", 3, 11, [4, 5]],
	[3, "2", 4, 12, [7]],
	[4, "4", 5, 12, [8]],
	[5, "7", 6, 12, [10]],
	[6, "5", 7, 12, [11]],
	[7, "1", 8, 12, [13]],
	[8, "8", 9, 12, [14, 15]],
	[9, "5", 10, 12, [17]],
	[10, "6", 11, 12, [20]],
	[11, "3", 12, 12, [22]],
	[12, "2", 13, 12, [23, 24]],
	[13, "4", 14, 12, [25]],
	[14, "2", 15, 12, [28]],
	[15, "1", 16, 12, [30]],
	[16, "3", 17, 12, [32, 34]],
	[17, "6", 18, 12, [37, 38]],
	[18, "4", 19, 12, [39]],
	[19, "7", 20, 12, [43, 44]],
	[20, "3", 21, 12, [45, 46]],
	[21, "2", 22, 12, [47]],
	[22, "8", 23, 12, [51]],
	[23, "8", 24, 12, [52, 54]],
	[24, "6", 25, 12, [56]],
	[25, "4", 26, 12, [58]],
	[26, "7", 27, 12, [60]],
	[27, "3", 28, 12, [63]],
	[28, "2", 29, 12, [66, 67]],
	[29, "1", 30, 12, [69, 70]],
	[38, "8", 37, 8, [15]],
	[39, "6", 38, 9, [38]],
	[40, "3", 39, 10, [32]],
];
// Resends: [disclosure no, ticket, days ago] (BR-DISC-15): same PDF as the latest send.
const RESENDS: [number, number, number][] = [
	[1, 1, 4],
	[16, 34, 3],
	[19, 43, 5],
];

const pad = (n: number) => String(n).padStart(4, "0");
const staff = (n: number) => `usr-000${2 + (n % 8)}`;
const pdfOf = new Map(SENDS.map(([dis, , pdf]) => [dis, pdf]));
const keyOf = new Map(SENDS.map(([dis, key]) => [dis, key]));

type Row = Omit<DisclosureSend, "id">;
const rows: Row[] = [];
for (const [dis, key, pdf, ago, tickets] of SENDS) {
	const email = EMAIL[dis];
	for (const t of tickets)
		rows.push({
			fkDisclosureID: `dsc-${pad(dis)}`,
			fkTicketID: `tkt-${pad(t)}`,
			DateSent: d(-ago),
			ynResend: false,
			fkSentByUserID: staff(dis),
			DateRecorded: `${d(-ago)}T11:00:00`,
			Channel: email ? "email" : "fax",
			SentTo: email ?? FAX[key] ?? "",
			fkDisclosurePdfID: `dpf-${pad(pdf)}`,
		});
}
for (const [dis, t, ago] of RESENDS)
	rows.push({
		fkDisclosureID: `dsc-${pad(dis)}`,
		fkTicketID: `tkt-${pad(t)}`,
		DateSent: d(-ago),
		ynResend: true,
		fkSentByUserID: staff(dis + 1),
		DateRecorded: `${d(-ago)}T14:30:00`,
		Channel: "fax",
		SentTo: FAX[keyOf.get(dis) ?? ""] ?? "",
		fkDisclosurePdfID: `dpf-${pad(pdfOf.get(dis) ?? 1)}`,
	});

export const mockDisclosureSends: DisclosureSend[] = rows.map((r, i) => ({
	id: `dsn-${pad(i + 1)}`,
	...r,
}));
