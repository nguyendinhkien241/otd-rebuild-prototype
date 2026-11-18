import type { Invoice } from "./model/types";

const DAY = 86_400_000;
const d = (n: number) =>
	new Date(Date.now() + n * DAY).toISOString().slice(0, 10);
/** Date in the calendar month k months from now (k = -1 is last month); the day is clamped to the month length. */
const mo = (k: number, day: number) => {
	const t = new Date();
	const y = t.getUTCFullYear();
	const m = t.getUTCMonth() + k;
	const last = new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
	return new Date(Date.UTC(y, m, Math.min(day, last)))
		.toISOString()
		.slice(0, 10);
};

type Row = (string | number | boolean | undefined)[];
const pick = (keys: readonly string[], r: Row) =>
	Object.fromEntries(
		keys.map((k, i) => [k, r[i]]).filter(([, x]) => x !== undefined),
	) as unknown as Omit<Invoice, "id">;

const KEYS = [
	"fkTicketID",
	"InvoiceDate",
	"fkOfficeID",
	"fkUserID",
	"Status",
	"VoidReason",
	"VoidDate",
	"fkVoidUserID",
] as const;

// Invoice numbers run 10001 + index; invoice id order = issue order. inv-0031 is Void (its line was issued again on a later invoice).
const ROWS: Row[] = [
	["tkt-0069", d(-140), "off-0001", "usr-0002", "Issued"],
	["tkt-0057", d(-139), "off-0002", "usr-0004", "Issued"],
	["tkt-0055", d(-129), "off-0003", "usr-0002", "Issued"],
	["tkt-0061", d(-125), "off-0001", "usr-0002", "Issued"],
	["tkt-0052", d(-119), "off-0002", "usr-0003", "Issued"],
	["tkt-0073", d(-110), "off-0001", "usr-0001", "Issued"],
	["tkt-0048", d(-100), "off-0001", "usr-0001", "Issued"],
	["tkt-0051", d(-99), "off-0002", "usr-0002", "Issued"],
	["tkt-0045", mo(-3, 21), "off-0001", "usr-0004", "Issued"],
	["tkt-0049", mo(-3, 29), "off-0001", "usr-0005", "Issued"],
	["tkt-0035", d(-80), "off-0002", "usr-0006", "Issued"],
	["tkt-0012", d(-69), "off-0001", "usr-0005", "Issued"],
	["tkt-0035", d(-69), "off-0002", "usr-0006", "Issued"],
	["tkt-0019", d(-59), "off-0001", "usr-0008", "Issued"],
	["tkt-0040", d(-59), "off-0002", "usr-0001", "Issued"],
	["tkt-0026", d(-58), "off-0001", "usr-0007", "Issued"],
	["tkt-0041", d(-57), "off-0002", "usr-0003", "Issued"],
	["tkt-0018", d(-55), "off-0001", "usr-0008", "Issued"],
	["tkt-0012", d(-54), "off-0001", "usr-0005", "Issued"],
	["tkt-0026", d(-54), "off-0001", "usr-0007", "Issued"],
	["tkt-0027", d(-51), "off-0001", "usr-0007", "Issued"],
	["tkt-0063", mo(-2, 28), "off-0001", "usr-0003", "Issued"],
	["tkt-0039", d(-49), "off-0002", "usr-0002", "Issued"],
	["tkt-0043", d(-44), "off-0002", "usr-0002", "Issued"],
	["tkt-0023", d(-43), "off-0001", "usr-0002", "Issued"],
	["tkt-0011", d(-39), "off-0001", "usr-0004", "Issued"],
	["tkt-0012", d(-39), "off-0001", "usr-0005", "Issued"],
	["tkt-0037", d(-39), "off-0003", "usr-0007", "Issued"],
	["tkt-0014", d(-38), "off-0002", "usr-0003", "Issued"],
	["tkt-0017", d(-34), "off-0001", "usr-0001", "Issued"],
	["tkt-0011", d(-29), "off-0001", "usr-0004", "Issued"],
	[
		"tkt-0014",
		d(-29),
		"off-0002",
		"usr-0003",
		"Void",
		"Wrong service selected on the first invoice.",
		`${d(-21)}T14:20:00`,
		"usr-0001",
	],
	["tkt-0001", d(-28), "off-0001", "usr-0001", "Issued"],
	["tkt-0032", d(-26), "off-0001", "usr-0003", "Issued"],
	["tkt-0025", d(-24), "off-0002", "usr-0004", "Issued"],
	["tkt-0030", d(-22), "off-0001", "usr-0002", "Issued"],
	["tkt-0014", d(-20), "off-0002", "usr-0003", "Issued"],
	["tkt-0007", d(-19), "off-0001", "usr-0002", "Issued"],
	["tkt-0013", d(-19), "off-0001", "usr-0003", "Issued"],
	["tkt-0003", d(-15), "off-0003", "usr-0002", "Issued"],
	["tkt-0002", d(-14), "off-0001", "usr-0003", "Issued"],
	["tkt-0016", d(-13), "off-0002", "usr-0006", "Issued"],
	["tkt-0010", d(-12), "off-0002", "usr-0002", "Issued"],
	["tkt-0066", d(-10), "off-0001", "usr-0003", "Issued"],
	["tkt-0006", d(-10), "off-0003", "usr-0004", "Issued"],
	["tkt-0001", d(-9), "off-0001", "usr-0002", "Issued"],
	["tkt-0002", d(-9), "off-0001", "usr-0002", "Issued"],
	["tkt-0020", d(-9), "off-0003", "usr-0001", "Issued"],
	["tkt-0006", d(-8), "off-0003", "usr-0003", "Issued"],
	["tkt-0067", d(-7), "off-0001", "usr-0003", "Issued"],
	["tkt-0009", d(-6), "off-0002", "usr-0003", "Issued"],
	["tkt-0008", d(-1), "off-0002", "usr-0001", "Issued"],
];

// fkSnapshotID: snp-0101 and up are the PDF copies of the W2 documents (SnapShot rows still to be added by the owner of snap-shot).
export const mockInvoices: Invoice[] = ROWS.map((r, i) => ({
	id: `inv-${String(i + 1).padStart(4, "0")}`,
	...pick(KEYS, r),
	InvoiceNumber: 10001 + i,
	fkSnapshotID: `snp-${String(101 + i).padStart(4, "0")}`,
}));
