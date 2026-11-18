import type { DisclosurePdf } from "./model/types";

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
const staff = (n: number) => `usr-000${2 + (n % 8)}`;

// [pdf no, disclosure no, days ago, court no, fax key]. fkSnapshotID = snp-(23 + pdf no): the "Disclosure Request" rows
// appended to the snap-shot mock (see the W3b hand-over notes). Court = Case.fkCourtID at generation time (BR-DISC-12).
const ROWS: [number, number, number, number, string][] = [
	[1, 1, 13, 1, "1p3"],
	[2, 1, 12, 1, "1p3"],
	[3, 2, 11, 1, "1"],
	[4, 3, 12, 2, "2"],
	[5, 4, 12, 4, "4"],
	[6, 5, 12, 7, "7"],
	[7, 6, 12, 5, "5"],
	[8, 7, 12, 1, "1"],
	[9, 8, 12, 8, "8"],
	[10, 9, 12, 5, "5"],
	[11, 10, 12, 6, "6"],
	[12, 11, 12, 3, "3"],
	[13, 12, 12, 2, "2"],
	[14, 13, 12, 4, "4"],
	[15, 14, 12, 2, "2"],
	[16, 15, 12, 1, "1"],
	[17, 16, 12, 3, "3"],
	[18, 17, 12, 6, "6"],
	[19, 18, 12, 4, "4"],
	[20, 19, 12, 7, "7"],
	[21, 20, 12, 3, "3"],
	[22, 21, 12, 2, "2"],
	[23, 22, 12, 8, "8"],
	[24, 23, 12, 8, "8"],
	[25, 24, 12, 6, "6"],
	[26, 25, 12, 4, "4"],
	[27, 26, 12, 7, "7"],
	[28, 27, 12, 3, "3"],
	[29, 28, 12, 2, "2"],
	[30, 29, 12, 1, "1"],
	[31, 30, 2, 1, "1"],
	[32, 32, 4, 6, "6"],
	[33, 33, 5, 3, "3"],
	[34, 34, 3, 4, "4"],
	[35, 35, 9, 2, "2"],
	[36, 36, 1, 8, "8"],
	[37, 38, 8, 8, "8"],
	[38, 39, 9, 6, "6"],
	[39, 40, 10, 3, "3"],
];

const pad = (n: number) => String(n).padStart(4, "0");

export const mockDisclosurePdfs: DisclosurePdf[] = ROWS.map(
	([no, dis, ago, crt, key]) => ({
		id: `dpf-${pad(no)}`,
		fkDisclosureID: `dsc-${pad(dis)}`,
		fkSnapshotID: `snp-${pad(23 + no)}`,
		DateGenerated: `${d(-ago)}T10:00:00`,
		fkGeneratedByUserID: staff(dis),
		fkCourtID: `crt-${pad(crt)}`,
		PrintedFaxArea: (FAX[key] ?? "").slice(0, 3),
		PrintedFaxNum: (FAX[key] ?? "").slice(4),
	}),
);
