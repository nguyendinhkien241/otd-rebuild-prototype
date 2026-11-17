"use client";

import { ArrowRight } from "lucide-react";
import type { ReactNode } from "react";
import { Badge } from "./badge";
import { Link } from "./link";

export interface TodayCardProps {
	title: string;
	count: number;
	/** Colour of the count: "danger" for overdue or blocking queues, "warning" for attention. */
	tone?: "default" | "warning" | "danger";
	/** The page of the queue. */
	href: string;
	/** Link text, e.g. "Open tasks". */
	linkLabel: string;
	/** Up to 5 short summary lines (TodayCard renders them as given). */
	children?: ReactNode;
	/** `card-<slug>`; the link gets `<testid>-link`. */
	"data-testid": string;
}

const badgeTone = {
	default: "neutral",
	warning: "warning",
	danger: "danger",
} as const;

/** One block of the home page: title and count, a few summary lines, a link to the queue.
 *  Sits on a hairline (no card box), like every grouped surface of the app. */
export function TodayCard({
	title,
	count,
	tone = "default",
	href,
	linkLabel,
	children,
	...rest
}: TodayCardProps) {
	const testId = rest["data-testid"];
	return (
		<section
			aria-label={title}
			className="border-line flex min-w-0 flex-col border-t pt-4"
			data-testid={testId}
		>
			<div className="flex items-center justify-between gap-3">
				<h2 className="text-fg text-lead truncate font-semibold">{title}</h2>
				<Badge tone={badgeTone[tone]}>
					<span className="tabular-nums">{count}</span>
				</Badge>
			</div>
			{children ? (
				<div className="text-body text-fg-2 mt-3 flex flex-col">{children}</div>
			) : null}
			<div className="mt-4">
				<Link
					className="text-body inline-flex items-center gap-1.5"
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
}: {
	children: ReactNode;
	aside?: ReactNode;
}) {
	return (
		<div className="border-line flex h-9 items-center justify-between gap-4 border-b last:border-b-0">
			<span className="min-w-0 truncate">{children}</span>
			{aside ? (
				<span className="text-fg-muted shrink-0 tabular-nums">{aside}</span>
			) : null}
		</div>
	);
}
