"use client";

import { CalendarDays, ChevronLeft, ChevronRight } from "lucide-react";
import {
	Calendar,
	CalendarCell,
	CalendarGrid,
	CalendarGridBody,
	CalendarGridHeader,
	CalendarHeaderCell,
	type DateInputProps,
	DateSegment,
	Dialog,
	Heading,
	Popover,
	Button as RACButton,
	RangeCalendar,
} from "react-aria-components";

export const segmentClass =
	"rounded-badge px-px tabular-nums caret-transparent outline-none data-[type=literal]:px-0 data-[focused]:bg-accent data-[focused]:text-white data-[placeholder]:text-fg-muted data-[type=literal]:text-fg-muted";

type SegmentData = Parameters<DateInputProps["children"]>[0];

export function Segment({ segment }: { segment: SegmentData }) {
	return <DateSegment className={segmentClass} segment={segment} />;
}

const navButtonClass =
	"flex size-8 items-center justify-center rounded-control text-fg-2 outline-none is-focus:outline-2 is-focus:outline-accent is-hover:bg-hover";

const cellClass =
	"flex size-9 items-center justify-center rounded-control text-body tabular-nums outline-none data-[focus-visible]:outline-2 data-[focus-visible]:outline-accent data-[hovered]:bg-hover data-[disabled]:text-fg-faint data-[outside-month]:text-fg-faint data-[unavailable]:text-fg-faint data-[unavailable]:line-through data-[selected]:bg-primary data-[selected]:text-on-primary";

const rangeCellClass =
	"flex size-9 items-center justify-center text-body tabular-nums outline-none data-[focus-visible]:outline-2 data-[focus-visible]:outline-accent data-[hovered]:bg-hover data-[disabled]:text-fg-faint data-[outside-month]:text-fg-faint data-[selected]:bg-primary-bg data-[selection-end]:rounded-r-control data-[selection-start]:rounded-l-control data-[selection-end]:bg-primary data-[selection-start]:bg-primary data-[selection-end]:text-on-primary data-[selection-start]:text-on-primary";

/** Calendar button inside a date group (`<id>-open`). */
export function CalendarButton({ testId }: { testId: string }) {
	return (
		<RACButton
			aria-label="Open calendar"
			className="rounded-badge text-fg-muted is-focus:outline-2 is-focus:outline-accent is-hover:bg-hover is-hover:text-fg flex size-7 shrink-0 items-center justify-center outline-none"
			data-testid={`${testId}-open`}
		>
			<CalendarDays aria-hidden="true" className="size-4" strokeWidth={1.75} />
		</RACButton>
	);
}

function CalendarHeader({ testId }: { testId: string }) {
	return (
		<header className="mb-2 flex items-center justify-between">
			<RACButton
				className={navButtonClass}
				data-testid={`${testId}-prev`}
				slot="previous"
			>
				<ChevronLeft aria-hidden="true" className="size-4" strokeWidth={1.75} />
			</RACButton>
			<Heading className="text-body font-semibold" />
			<RACButton
				className={navButtonClass}
				data-testid={`${testId}-next`}
				slot="next"
			>
				<ChevronRight
					aria-hidden="true"
					className="size-4"
					strokeWidth={1.75}
				/>
			</RACButton>
		</header>
	);
}

/** Popover with a month calendar (single date or range). */
export function CalendarPopover({
	testId,
	range,
}: {
	testId: string;
	range?: boolean;
}) {
	return (
		<Popover
			className="rounded-control border-line bg-paper shadow-popover border p-3 outline-none"
			offset={4}
		>
			<Dialog
				aria-label="Calendar"
				className="outline-none"
				data-testid={`${testId}-calendar`}
			>
				{range ? (
					<RangeCalendar className="w-64">
						<CalendarHeader testId={testId} />
						<CalendarGrid className="w-full border-collapse">
							<CalendarGridHeader>
								{(day) => (
									<CalendarHeaderCell className="text-caption text-fg-muted pb-1 font-medium">
										{day}
									</CalendarHeaderCell>
								)}
							</CalendarGridHeader>
							<CalendarGridBody>
								{(date) => (
									<CalendarCell className={rangeCellClass} date={date} />
								)}
							</CalendarGridBody>
						</CalendarGrid>
					</RangeCalendar>
				) : (
					<Calendar className="w-64">
						<CalendarHeader testId={testId} />
						<CalendarGrid className="w-full border-collapse">
							<CalendarGridHeader>
								{(day) => (
									<CalendarHeaderCell className="text-caption text-fg-muted pb-1 font-medium">
										{day}
									</CalendarHeaderCell>
								)}
							</CalendarGridHeader>
							<CalendarGridBody>
								{(date) => <CalendarCell className={cellClass} date={date} />}
							</CalendarGridBody>
						</CalendarGrid>
					</Calendar>
				)}
			</Dialog>
		</Popover>
	);
}
