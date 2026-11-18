const MONTHS = [
	"Jan",
	"Feb",
	"Mar",
	"Apr",
	"May",
	"Jun",
	"Jul",
	"Aug",
	"Sep",
	"Oct",
	"Nov",
	"Dec",
];

/** "2026-11-24" (or "2026-11-24T09:00") -> "Nov 24, 2026". Deterministic so server and client render the same string. */
export function formatDate(iso: string | null | undefined): string {
	if (!iso) return "";
	const [y, m, d] = iso.slice(0, 10).split("-").map(Number);
	if (!y || !m || !d) return iso;
	return `${MONTHS[m - 1]} ${d}, ${y}`;
}

/** "09:00" (or "2026-11-24T09:00") -> "9:00 AM". */
export function formatTime(value: string | null | undefined): string {
	if (!value) return "";
	const hhmm = value.includes("T") ? (value.split("T")[1] ?? "") : value;
	const [h = 0, min = 0] = hhmm.split(":").map(Number);
	if (Number.isNaN(h) || Number.isNaN(min)) return value;
	const suffix = h >= 12 ? "PM" : "AM";
	const h12 = h % 12 === 0 ? 12 : h % 12;
	return `${h12}:${String(min).padStart(2, "0")} ${suffix}`;
}

/** "2026-11-24T09:00" -> "Nov 24, 2026, 9:00 AM". A date without time gives the date only. */
export function formatDateTime(iso: string | null | undefined): string {
	if (!iso) return "";
	const [date = "", time] = iso.split(/[T ]/);
	return time ? `${formatDate(date)}, ${formatTime(time)}` : formatDate(date);
}

/** CAD money with two decimals: 1356 -> "$1,356.00". Negative uses a minus sign. */
export function formatMoney(n: number | null | undefined): string {
	if (n === null || n === undefined || Number.isNaN(n)) return "";
	const abs = Math.abs(n);
	const [int = "0", dec = "00"] = abs.toFixed(2).split(".");
	const grouped = int.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
	return `${n < 0 ? "-" : ""}$${grouped}.${dec}`;
}

/** Local calendar date "YYYY-MM-DD" (office time zone = the browser's, BR-TRU-04 SA-02); default today. */
export function localDate(d: Date = new Date()): string {
	const pad = (n: number) => String(n).padStart(2, "0");
	return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function formatYesNo(v: boolean | null | undefined): string {
	return v ? "Yes" : "No";
}
