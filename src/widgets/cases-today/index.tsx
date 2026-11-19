"use client";

import { CalendarClock } from "lucide-react";
import { useCaseLookups, useUpcomingCourtTickets } from "@/features/cases-core";
import { formatTime, localDate } from "@/shared/lib/format";
import { Mono, TodayCard, TodayGroup, TodayLine } from "@/shared/ui";

/** Same day next month ("2026-11-18" -> "2026-12-18"), clamped to the month's last day. */
function inOneMonth(day: string): string {
	const [y = 0, m = 1, d = 1] = day.split("-").map(Number);
	const lastDay = new Date(y, m + 1, 0).getDate();
	const date = new Date(y, m, Math.min(d, lastDay));
	return localDate(date);
}

/** The day `n` days after `day` ("2026-11-19", 6 -> "2026-11-25"). */
function addDays(day: string, n: number): string {
	const [y = 0, m = 1, d = 1] = day.split("-").map(Number);
	return localDate(new Date(y, m - 1, d + n));
}

const dayLabel = (day: string, today: string): string => {
	if (day === today) return "Today";
	if (day === addDays(today, 1)) return "Tomorrow";
	const [y = 0, m = 1, d = 1] = day.split("-").map(Number);
	return new Date(y, m - 1, d).toLocaleDateString("en-US", {
		weekday: "short",
		month: "short",
		day: "numeric",
	});
};

/** Court dates of the default range (one month, REQ-CASE-16, BR-CASE-36) and of the next 7 days (today included). */
export function useCourtDateWindows() {
	const today = localDate();
	const month = useUpcomingCourtTickets({ from: today, to: inOneMonth(today) });
	const weekEnd = addDays(today, 6);
	const week = month.filter((u) => (u.kase["1stApp"] ?? "") <= weekEnd);
	return { today, month, week };
}

const WEEK_LINES = 12;

/** Home block "Upcoming court dates" (REQ-CASE-16, BR-CASE-36): the count covers the default range (one month);
 *  the lines show this week grouped by day, earliest first. */
export function CasesTodayUpcoming() {
	const { today, month, week } = useCourtDateWindows();
	const lookups = useCaseLookups();
	const shown = week.slice(0, WEEK_LINES);
	const days = [...new Set(shown.map((u) => u.kase["1stApp"] ?? ""))];
	const rest = week.length - shown.length;
	return (
		<TodayCard
			count={month.length}
			data-testid="card-cases-upcoming-court-dates"
			href="/cases/watch-list"
			icon={<CalendarClock strokeWidth={1.75} />}
			linkLabel="Open watch list"
			subtitle={`${week.length} this week · ${month.length} within a month`}
			title="Upcoming court dates"
		>
			{week.length === 0 ? (
				<TodayLine>No court date in the next 7 days.</TodayLine>
			) : (
				days.map((day) => {
					const items = shown.filter((u) => u.kase["1stApp"] === day);
					return (
						<div className="flex flex-col" data-day={day} key={day}>
							<TodayGroup
								aside={
									week.filter((u) => u.kase["1stApp"] === day).length
								}
								label={dayLabel(day, today)}
							/>
							{items.map(({ ticket, kase }) => (
								<TodayLine
									aside={kase.Time ? formatTime(kase.Time) : ""}
									key={ticket.id}
								>
									<Mono>{ticket.POT}</Mono>
									<span className="text-fg-muted">
										{` · ${lookups.courtName(kase.fkCourtID) ?? ""}`}
									</span>
								</TodayLine>
							))}
						</div>
					);
				})
			)}
			{rest > 0 ? (
				<p className="text-caption text-fg-muted pt-2">
					{`${rest} more this week on the watch list`}
				</p>
			) : null}
		</TodayCard>
	);
}
