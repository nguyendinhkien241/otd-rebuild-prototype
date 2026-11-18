"use client";

import { useCaseLookups, useUpcomingCourtTickets } from "@/features/cases-core";
import { formatDate, formatTime, localDate } from "@/shared/lib/format";
import { TodayCard, TodayLine } from "@/shared/ui";

/** Same day next month ("2026-11-18" -> "2026-12-18"), clamped to the month's last day. */
function inOneMonth(day: string): string {
	const [y = 0, m = 1, d = 1] = day.split("-").map(Number);
	const lastDay = new Date(y, m + 1, 0).getDate();
	const date = new Date(y, m, Math.min(d, lastDay));
	return localDate(date);
}

/** Home block "Upcoming court dates" (REQ-CASE-16, BR-CASE-36): tickets with a court date in the next month. */
export function CasesTodayUpcoming() {
	const today = localDate();
	const upcoming = useUpcomingCourtTickets({
		from: today,
		to: inOneMonth(today),
	});
	const lookups = useCaseLookups();
	return (
		<TodayCard
			count={upcoming.length}
			data-testid="card-cases-upcoming-court-dates"
			href="/cases/watch-list"
			linkLabel="Open watch list"
			title="Upcoming court dates"
		>
			{upcoming.slice(0, 5).map(({ ticket, kase }) => (
				<TodayLine
					aside={`${formatDate(kase["1stApp"])}${kase.Time ? `, ${formatTime(kase.Time)}` : ""}`}
					key={ticket.id}
				>
					{[ticket.POT, lookups.courtName(kase.fkCourtID)]
						.filter(Boolean)
						.join(", ")}
				</TodayLine>
			))}
		</TodayCard>
	);
}
