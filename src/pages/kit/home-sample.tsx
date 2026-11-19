"use client";

import {
	CalendarClock,
	FileWarning,
	Landmark,
	ListChecks,
	PackageCheck,
} from "lucide-react";
import {
	ColumnChart,
	type ColumnDatum,
	CountChip,
	Mono,
	SegmentBar,
	TodayCard,
	TodayLine,
} from "@/shared/ui";
import { KitSection } from "./section";

const ICON = { strokeWidth: 1.75 } as const;
const WEEKDAYS = ["Thu", "Fri", "Sat", "Sun", "Mon", "Tue", "Wed"];
const COUNTS = [0, 1, 2, 5, 2, 3, 2, 2, 1, 1, 2, 1, 2, 2];
const DAYS: ColumnDatum[] = COUNTS.map((value, i) => {
	const day = 19 + i > 30 ? 19 + i - 30 : 19 + i;
	const label = WEEKDAYS[i % 7] ?? "";
	return {
		id: `day-${i}`,
		label,
		sublabel: String(day),
		value,
		emphasis: i === 0,
		description: `${label} ${day}: ${value} tickets`,
	};
});

/** Pattern "Trang đầu" (v5 bento): 12-column grid, most urgent first. Row one holds the urgent queues (top rule in
 *  the level colour), the wide block with a chart takes 8 columns, a row that does not fill 12 columns shares
 *  them evenly; cards in a row are as tall as the tallest. */
export function KitHomeSample() {
	return (
		<KitSection
			id="kit-home"
			note="Pattern: home page. Each block is one queue from the spec: a large count in its level colour with a caption, a few lines or a chart, and a link to the queue's page. Order in TODAY (src/pages/home/today.ts) is the priority; a wide block (with a chart) takes 8 of 12 columns."
			title="Home pattern"
		>
			<div className="grid grid-cols-12 gap-4">
				<div className="col-span-4 flex flex-col *:flex-1">
					<TodayCard
						aside={
							<CountChip count={1} size="md" suffix="overdue" tone="danger" />
						}
						caption="due today or earlier"
						count={4}
						data-testid="card-kit-my-tasks"
						href="/_kit#kit-list"
						icon={<ListChecks {...ICON} />}
						linkLabel="Open my tasks"
						title="My tasks"
						tone="danger"
					>
						<div className="mb-2">
							<SegmentBar
								aria-label="My open tasks by due date"
								data-testid="card-kit-my-tasks-split"
								segments={[
									{ id: "overdue", label: "Overdue", value: 1, tone: "danger" },
									{
										id: "today",
										label: "Due today",
										value: 3,
										tone: "warning",
									},
									{ id: "later", label: "Later", value: 5, tone: "brand" },
									{
										id: "none",
										label: "No due date",
										value: 0,
										tone: "neutral",
									},
								]}
							/>
						</div>
						<TodayLine aside="Overdue" asideTone="danger">
							Request disclosure, 24117
						</TodayLine>
						<TodayLine aside="Today">
							Call client before court date, 24185
						</TodayLine>
					</TodayCard>
				</div>
				<div className="col-span-4 flex flex-col *:flex-1">
					<TodayCard
						aside={
							<span className="text-body text-fg-muted">
								<span className="text-danger font-semibold tabular-nums">
									-$165.50
								</span>{" "}
								in total
							</span>
						}
						caption="tickets below zero"
						count={2}
						data-testid="card-kit-trust-shortfalls"
						href="/_kit#kit-list"
						icon={<Landmark {...ICON} />}
						linkLabel="Open balances"
						title="Trust shortfalls"
						tone="danger"
					>
						<TodayLine aside="-$120.00" asideTone="danger">
							<Mono>P26-481733</Mono> · Raman, Priya
						</TodayLine>
						<TodayLine aside="-$45.50" asideTone="danger">
							<Mono>P26-299104</Mono> · Mensah, Kwame
						</TodayLine>
					</TodayCard>
				</div>
				<div className="col-span-4 flex flex-col *:flex-1">
					<TodayCard
						caption="requests past due"
						count={3}
						data-testid="card-kit-overdue-disclosure"
						href="/_kit#kit-list"
						icon={<FileWarning {...ICON} />}
						linkLabel="Open overdue list"
						title="Overdue disclosure"
						tone="danger"
					>
						<TodayLine aside="12 days" asideTone="danger">
							Raman · P26-481733
						</TodayLine>
						<TodayLine aside="9 days" asideTone="danger">
							Fraser · H3336047
						</TodayLine>
						<TodayLine aside="4 days" asideTone="danger">
							Cohen · P26-567607
						</TodayLine>
					</TodayCard>
				</div>
				<div className="col-span-8 flex flex-col *:flex-1">
					<TodayCard
						aside={
							<span className="text-body text-fg-muted">
								<span className="text-fg text-heading font-semibold tabular-nums">
									15
								</span>{" "}
								in the next 7 days
							</span>
						}
						caption="tickets in court in the next month"
						count={37}
						data-testid="card-kit-court-dates"
						href="/_kit#kit-list"
						icon={<CalendarClock {...ICON} />}
						linkLabel="Open watch list"
						title="Upcoming court dates"
						tone="brand"
					>
						<div className="grid grid-cols-[minmax(0,1fr)_17rem] gap-6">
							<ColumnChart
								aria-label="Tickets in court per day, next 14 days"
								data={DAYS}
								data-testid="card-kit-court-dates-chart"
								height={112}
							/>
							<div className="flex min-w-0 flex-col">
								<p className="text-caption text-fg-muted mb-1 font-medium">
									Next up
								</p>
								<TodayLine aside="Nov 20, 2:00 PM">
									<Mono>K3473501</Mono> · Newmarket
								</TodayLine>
								<TodayLine aside="Nov 21, 10:30 AM">
									<Mono>25593819</Mono> · Mississauga
								</TodayLine>
								<TodayLine aside="Nov 22, 10:30 AM">
									<Mono>P25-918430</Mono> · Scarborough
								</TodayLine>
							</div>
						</div>
					</TodayCard>
				</div>
				<div className="col-span-4 flex flex-col *:flex-1">
					<TodayCard
						caption="tickets with disclosure to pick up"
						count={2}
						data-testid="card-kit-ready"
						href="/_kit#kit-list"
						icon={<PackageCheck {...ICON} />}
						linkLabel="Open ready list"
						title="Ready for pickup"
						tone="brand"
					>
						<TodayLine aside="Nov 20, 2026">Lindqvist · K3473501</TodayLine>
						<TodayLine aside="Nov 21, 2026">Wright · 25593819</TodayLine>
					</TodayCard>
				</div>
			</div>
		</KitSection>
	);
}
