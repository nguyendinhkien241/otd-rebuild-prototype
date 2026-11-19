"use client";

import { ArrowRight } from "lucide-react";
import { createContext, type ReactNode, useContext } from "react";
import { cn } from "@/shared/lib/cn";

const TodayQuietContext = createContext(false);

/** Wraps the lower-priority blocks of the home dashboard: their TodayCards render quiet (rail fill, no border,
 *  no level rule, grey icon); the count chip keeps its level. */
export function TodayQuiet({ children }: { children: ReactNode }) {
	return (
		<TodayQuietContext.Provider value={true}>{children}</TodayQuietContext.Provider>
	);
}
import { CountChip } from "./count-chip";
import { Link } from "./link";

export interface TodayCardProps {
	title: string;
	count: number;
	/** Level of the queue: "danger" for overdue or blocking work, "warning" for attention. A count of 0 is quiet. */
	tone?: "default" | "warning" | "danger";
	/** A lucide icon element that names the queue (shown in a tinted square before the title). */
	icon?: ReactNode;
	/** One caption line under the title (e.g. the range the count covers). */
	subtitle?: ReactNode;
	/** The page of the queue. */
	href: string;
	/** Link text, e.g. "Open tasks". */
	linkLabel: string;
	/** Summary lines (TodayCard renders them as given). */
	children?: ReactNode;
	/** `card-<slug>`; the link gets `<testid>-link`. */
	"data-testid": string;
}

const chipTone = {
	default: "neutral",
	warning: "warning",
	danger: "danger",
} as const;
const iconTone = {
	default: "bg-primary-bg text-primary-fg",
	warning: "bg-warning-bg text-warning",
	danger: "bg-danger-bg text-danger",
} as const;
const ruleTone = {
	default: "border-l-line",
	warning: "border-l-warning",
	danger: "border-l-danger",
} as const;

/** One block of the home dashboard (v5): a 1px hairline box whose left edge carries the level of the queue
 *  (3px danger or warning rule while work is waiting), an icon that names the queue, a tinted count, the summary
 *  lines and a link to the queue. */
export function TodayCard({
	title,
	count,
	tone = "default",
	icon,
	subtitle,
	href,
	linkLabel,
	children,
	...rest
}: TodayCardProps) {
	const testId = rest["data-testid"];
	const level = count === 0 ? "default" : tone;
	const quiet = useContext(TodayQuietContext);
	return (
		<section
			aria-label={title}
			className={cn(
				"rounded-surface flex min-w-0 flex-col border px-5 pt-4 pb-4",
				quiet ? "bg-rail border-transparent" : "border-line bg-paper",
				!quiet && level !== "default" && cn("border-l-3", ruleTone[level]),
			)}
			data-quiet={quiet ? "" : undefined}
			data-testid={testId}
			data-level={level}
		>
			<div className="flex items-center gap-3">
				{icon ? (
					<span
						aria-hidden="true"
						className={cn(
							"rounded-control flex size-8 shrink-0 items-center justify-center [&_svg]:size-4",
							quiet ? "bg-paper text-fg-2" : iconTone[level],
						)}
					>
						{icon}
					</span>
				) : null}
				<div className="min-w-0 flex-1">
					<h2 className="text-fg text-lead truncate font-semibold">{title}</h2>
					{subtitle ? (
						<p className="text-caption text-fg-muted truncate">{subtitle}</p>
					) : null}
				</div>
				<CountChip count={count} size="md" tone={chipTone[tone]} />
			</div>
			{children ? (
				<div className="text-body text-fg-2 mt-3 flex flex-1 flex-col">
					{children}
				</div>
			) : (
				<div className="flex-1" />
			)}
			<div className="mt-3">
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
						asideTone === "danger" ? "text-danger font-medium" : "text-fg-muted",
					)}
				>
					{aside}
				</span>
			) : null}
		</div>
	);
}

/** A caption heading inside a TodayCard that groups the lines under it (e.g. a day). */
export function TodayGroup({
	label,
	aside,
}: {
	label: ReactNode;
	aside?: ReactNode;
}) {
	return (
		<div className="text-caption text-fg-muted flex items-center justify-between pt-3 pb-1 font-medium first:pt-0">
			<span>{label}</span>
			{aside ? <span className="tabular-nums">{aside}</span> : null}
		</div>
	);
}
