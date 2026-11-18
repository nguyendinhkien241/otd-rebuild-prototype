import { localDate } from "@/shared/lib/format";

/** The same day `n` months from `day` ("YYYY-MM-DD"), clamped to the last day of that month. */
export function shiftMonths(day: string, n: number): string {
	const [y = 0, m = 1, d = 1] = day.split("-").map(Number);
	const last = new Date(y, m - 1 + n + 1, 0).getDate();
	return localDate(new Date(y, m - 1 + n, Math.min(d, last)));
}
