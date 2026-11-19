"use client";

import { ArrowRight } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/shared/lib/cn";
import { Link } from "./link";

/** Level of a home block. danger: overdue or blocking work · warning: needs attention soon · brand: a headline queue
 *  with no urgency · neutral: just a size. A count of 0 always reads neutral (nothing is waiting). */
export type TodayTone = "neutral" | "brand" | "warning" | "danger";

export interface TodayCardProps {
	title: string;
	count: number;
	/** Level of the queue: colours the big count and the icon tile; danger and warning also draw the 3px top
	 *  rule while the count is above zero. Default "neutral". */
	tone?: TodayTone;
	/** A lucide icon element that names the queue (shown in a tinted square before the title). */
	icon?: ReactNode;
	/** Words after the big count, e.g. "due today or earlier". */
	caption?: ReactNode;
	/** Right of the count: a second figure, e.g. a CountChip "2 overdue" or "15 in the next 7 days". */
	aside?: ReactNode;
	/** The page of the queue. */
	href: string;
	/** Link text, e.g. "Open my tasks". */
	linkLabel: string;
	/** Summary lines, a chart or a breakdown (TodayCard renders them as given). */
	children?: ReactNode;
	className?: string;
	/** `card-<slug>`; the link gets `<testid>-link`. */
	"data-testid": string;
}

const countTone: Record<TodayTone, string> = {
	neutral: "text-fg",
	brand: "text-primary-fg",
	warning: "text-warning",
	danger: "text-danger",
};
const iconTone: Record<TodayTone, string> = {
	neutral: "bg-subtle text-fg-2",
	brand: "bg-primary-bg text-primary-fg",
	warning: "bg-warning-bg text-warning",
	danger: "bg-danger-bg text-danger",
};
const ruleTone: Partial<Record<TodayTone, string>> = {
	warning: "bg-warning-mark",
	danger: "bg-danger",
};

/** One block of the home bento (v5): 1px hairline box, a 3px level rule on the top edge while urgent work waits,
 *  an icon tile and title, a large count in the level colour with its caption and an optional second figure,
 *  then lines or a chart, and the link to the queue at the bottom. */
export function TodayCard({
	title,
	count,
	tone = "neutral",
	icon,
	caption,
	aside,
	href,
	linkLabel,
	children,
	className,
	...rest
}: TodayCardProps) {
	const testId = rest["data-testid"];
	const level: TodayTone = count === 0 ? "neutral" : tone;
	const rule = ruleTone[level];
	return (
		<section
			aria-label={title}
			className={cn(
				"rounded-surface border-line bg-paper relative flex min-w-0 flex-col overflow-hidden border px-5 pt-5 pb-4",
				className,
			)}
			data-level={level}
			data-testid={testId}
		>
			{rule ? (
				<span
					aria-hidden="true"
					className={cn("absolute inset-x-0 top-0 h-0.75", rule)}
				/>
			) : null}
			<div className="flex items-center gap-3">
				{icon ? (
					<span
						aria-hidden="true"
						className={cn(
							"rounded-control flex size-8 shrink-0 items-center justify-center [&_svg]:size-4",
							iconTone[level],
						)}
					>
						{icon}
					</span>
				) : null}
				<h2 className="text-fg text-lead truncate font-semibold">{title}</h2>
			</div>
			<div className="mt-3 flex items-end justify-between gap-4">
				<p className="flex min-w-0 items-baseline gap-2">
					<span
						className={cn(
							"text-metric font-semibold tabular-nums",
							countTone[level],
						)}
						data-testid={`${testId}-count`}
					>
						{count}
					</span>
					{caption ? (
						<span className="text-body text-fg-muted truncate">{caption}</span>
					) : null}
				</p>
				{aside ? <div className="mb-1 shrink-0">{aside}</div> : null}
			</div>
			{children ? (
				<div className="text-body text-fg-2 mt-3 flex flex-col">{children}</div>
			) : null}
			<div className="mt-auto pt-3" />
			<div className="border-line border-t pt-3">
				<Link
					className="text-body inline-flex items-center gap-1.5 font-medium"
					data-testid={`${testId}-link`}
					href={href}
				>
					{linkLabel}
					<ArrowRight
						aria-hidden="true"
						className="size-3.5"
						strokeWidth={1.75}
					/>
				</Link>
			</div>
		</section>
	);
}

/** One summary line inside a TodayCard: main text left, a short fact (date, amount) right. */
export function TodayLine({
	children,
	aside,
	asideTone = "muted",
}: {
	children: ReactNode;
	aside?: ReactNode;
	/** "danger" for an overdue fact (e.g. "Overdue", a negative balance). */
	asideTone?: "muted" | "danger";
}) {
	return (
		<div className="border-line flex h-9 items-center justify-between gap-4 border-b last:border-b-0">
			<span className="min-w-0 truncate">{children}</span>
			{aside ? (
				<span
					className={cn(
						"shrink-0 tabular-nums",
						asideTone === "danger"
							? "text-danger font-medium"
							: "text-fg-muted",
					)}
				>
					{aside}
				</span>
			) : null}
		</div>
	);
}
