"use client";

import { TodayCard, TodayLine } from "@/shared/ui";
import { KitSection } from "./section";

/** Pattern "Trang đầu": TodayCard blocks in a 3-column grid. */
export function KitHomeSample() {
	return (
		<KitSection
			id="kit-home"
			note="Pattern: home page. Each block is one queue from the spec: a count, up to five lines, and a link to the queue's page. Blocks sit on a hairline, no card boxes."
			title="Home pattern"
		>
			<div className="grid grid-cols-3 gap-x-10 gap-y-10">
				<TodayCard
					count={4}
					data-testid="card-kit-my-tasks"
					href="/_kit#kit-list"
					linkLabel="Open my tasks"
					title="My tasks"
				>
					<TodayLine aside="Overdue">Request disclosure, 24117</TodayLine>
					<TodayLine aside="Nov 19">
						Call client before court date, 24185
					</TodayLine>
					<TodayLine aside="Nov 20">Prepare trial binder, 24069</TodayLine>
					<TodayLine aside="Nov 21">Send retainer letter, 24233</TodayLine>
				</TodayCard>
				<TodayCard
					count={6}
					data-testid="card-kit-court-dates"
					href="/_kit#kit-list"
					linkLabel="Open watch list"
					title="Upcoming court dates"
				>
					<TodayLine aside="Nov 19, 9:00 AM">
						P26-481733, Toronto Old City Hall
					</TodayLine>
					<TodayLine aside="Nov 20, 1:30 PM">
						P26-402118, Oshawa Courthouse
					</TodayLine>
					<TodayLine aside="Nov 24, 9:00 AM">
						P26-377410, North York Courthouse
					</TodayLine>
				</TodayCard>
				<TodayCard
					count={2}
					data-testid="card-kit-trust-shortfalls"
					href="/_kit#kit-list"
					linkLabel="Open trust accounting"
					title="Trust shortfalls"
					tone="danger"
				>
					<TodayLine aside="-$120.00">P26-481733, Priya Raman</TodayLine>
					<TodayLine aside="-$45.50">P26-299104, Kwame Mensah</TodayLine>
				</TodayCard>
			</div>
		</KitSection>
	);
}
