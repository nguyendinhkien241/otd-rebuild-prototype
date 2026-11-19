"use client";

import { CalendarClock } from "lucide-react";
import { useCaseLookups, useUpcomingCourtTickets } from "@/features/cases-core";
import { formatDate, formatTime, localDate } from "@/shared/lib/format";
import {
	ColumnChart,
	type ColumnDatum,
	Mono,
	TodayCard,
	TodayLine,
} from "@/shared/ui";

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const CHART_DAYS = 14;
const NEXT_UP = 4;

function parts(day: string): [number, number, number] {
	const [y = 0, m = 1, d = 1] = day.split("-").map(Number);
	return [y, m, d];
}

/** Same day next month ("2026-11-18" -> "2026-12-18"), clamped to the month's last day. */
function inOneMonth(day: string): string {
	const [y, m, d] = parts(day);
	const lastDay = new Date(y, m + 1, 0).getDate();
	const date = new Date(y, m, Math.min(d, lastDay));
	return localDate(date);
}

/** The day `n` days after `day` ("2026-11-19", 6 -> "2026-11-25"). */
function addDays(day: string, n: number): string {
	const [y, m, d] = parts(day);
	return localDate(new Date(y, m - 1, d + n));
}

/** Court dates of the default range (one month, REQ-CASE-16, BR-CASE-36) and of the next 7 days (today included). */
export function useCourtDateWindows() {
	const today = localDate();
	const month = useUpcomingCourtTickets({ from: today, to: inOneMonth(today) });
	const weekEnd = addDays(today, 6);
	const week = month.filter(
		(u) => (u.kase["1stApp"] ?? "").slice(0, 10) <= weekEnd,
	);
	return { today, month, week };
}

/** Home block "Upcoming court dates" (REQ-CASE-16, BR-CASE-36): the count covers the default range (one month).
 *  The chart counts the same tickets per court date (`Case.1stApp`) for the next 14 days; "Next up" lists the
 *  nearest ones. */
export function CasesTodayUpcoming() {
	const { today, month, week } = useCourtDateWindows();
	const lookups = useCaseLookups();
	const perDay = new Map<string, number>();
	for (const { kase } of month) {
		const day = (kase["1stApp"] ?? "").slice(0, 10);
		perDay.set(day, (perDay.get(day) ?? 0) + 1);
	}
	const days: ColumnDatum[] = Array.from({ length: CHART_DAYS }, (_, i) => {
		const day = addDays(today, i);
		const [y, m, d] = parts(day);
		const weekday = WEEKDAYS[new Date(y, m - 1, d).getDay()] ?? "";
		const value = perDay.get(day) ?? 0;
		return {
			id: day,
			label: weekday,
			sublabel: String(d),
			value,
			emphasis: i === 0,
			description: `${i === 0 ? "Today, " : ""}${weekday}, ${formatDate(day)}: ${value} ${value === 1 ? "ticket" : "tickets"}`,
		};
	});
	return (
		<TodayCard
			aside={
				<span className="text-body text-fg-muted">
					<span className="text-fg text-heading font-semibold tabular-nums">
						{week.length}
					</span>{" "}
					in the next 7 days
				</span>
			}
			caption="tickets in court in the next month"
			count={month.length}
			data-testid="card-cases-upcoming-court-dates"
			href="/cases/watch-list"
			icon={<CalendarClock strokeWidth={1.75} />}
			linkLabel="Open watch list"
			title="Upcoming court dates"
			tone="brand"
		>
			<div className="grid grid-cols-[minmax(0,1fr)_17rem] gap-6">
				<ColumnChart
					aria-label="Tickets in court per day, next 14 days"
					data={days}
					data-testid="card-cases-upcoming-court-dates-chart"
					height={128}
				/>
				<div className="flex min-w-0 flex-col">
					<p className="text-caption text-fg-muted mb-1 font-medium">Next up</p>
					{month.length === 0 ? (
						<TodayLine>No court date in the next month.</TodayLine>
					) : (
						month.slice(0, NEXT_UP).map(({ ticket, kase }) => (
							<TodayLine
								aside={`${formatDate(kase["1stApp"]).replace(/, \d{4}$/, "")}${kase.Time ? `, ${formatTime(kase.Time)}` : ""}`}
								key={ticket.id}
							>
								<Mono>{ticket.POT}</Mono>
								<span className="text-fg-muted">
									{` · ${lookups.courtName(kase.fkCourtID) ?? ""}`}
								</span>
							</TodayLine>
						))
					)}
				</div>
			</div>
		</TodayCard>
	);
}
