"use client";

import type { ReactNode } from "react";
import { Link as RACLink } from "react-aria-components";
import { cn } from "@/shared/lib/cn";

/** Level of a figure. brand: a headline number with no urgency · danger: overdue or blocking · warning: a queue that
 *  needs work soon · neutral: context. A danger or warning figure of 0 reads as neutral (nothing is waiting). */
export type StatTone = "brand" | "danger" | "warning" | "neutral";

export interface StatTileProps {
	label: string;
	value: ReactNode;
	/** The count behind the tone: 0 makes a danger or warning tile quiet. Leave out for amounts. */
	count?: number;
	tone?: StatTone;
	/** A lucide icon element that names the figure (not decoration). */
	icon?: ReactNode;
	/** One short caption line under the figure. */
	hint?: ReactNode;
	/** The whole tile becomes a link to the list behind the figure. */
	href?: string;
	/** "lg": dashboard figures (metric size, stacked) · "md": stacked, title size · "sm": one compact row
	 *  (label and hint left, figure right, about 60px tall) for summaries above a list table. */
	size?: "lg" | "md" | "sm";
	/** A queue to work right now: a 3px rule in the level colour on the left edge. */
	emphasis?: boolean;
	"data-testid": string;
}

const valueTone: Record<StatTone, string> = {
	brand: "text-primary-fg",
	danger: "text-danger",
	warning: "text-warning",
	neutral: "text-fg",
};
const iconTone: Record<StatTone, string> = {
	brand: "bg-primary-bg text-primary-fg",
	danger: "bg-danger-bg text-danger",
	warning: "bg-warning-bg text-warning",
	neutral: "bg-subtle text-fg-2",
};
/** Fill of a compact queue tile (text stays AA: warning 6.1:1, danger 5.9:1, green 6.6:1). */
const fillTone: Record<StatTone, string> = {
	brand: "bg-primary-bg border-primary-line",
	danger: "bg-danger-bg border-danger-line",
	warning: "bg-warning-bg border-warning-line",
	neutral: "",
};
const ruleTone: Record<StatTone, string> = {
	brand: "border-l-primary",
	danger: "border-l-danger",
	warning: "border-l-warning",
	neutral: "border-l-line-strong",
};

/** One figure of a dashboard or summary strip (v5): icon and caption label, a large tabular figure in its level
 *  colour, an optional hint. 1px hairline box, 6px corners, no shadow. */
export function StatTile({
	label,
	value,
	count,
	tone = "neutral",
	icon,
	hint,
	href,
	size = "lg",
	emphasis,
	...rest
}: StatTileProps) {
	const shown: StatTone =
		count === 0 && (tone === "danger" || tone === "warning") ? "neutral" : tone;
	const testId = rest["data-testid"];
	const body =
		size === "sm" ? (
			<div className="flex items-center gap-3">
				{icon ? (
					<span
						aria-hidden="true"
						className={cn(
							"rounded-control flex size-8 shrink-0 items-center justify-center [&_svg]:size-4",
							emphasis && shown !== "neutral"
								? cn("bg-paper", valueTone[shown])
								: iconTone[shown],
						)}
					>
						{icon}
					</span>
				) : null}
				<div className="min-w-0 flex-1">
					<div className="text-body text-fg truncate font-medium">{label}</div>
					{hint ? (
						<div className="text-caption text-fg-muted truncate">{hint}</div>
					) : null}
				</div>
				<div
					className={cn(
						"text-heading shrink-0 font-semibold tabular-nums",
						valueTone[shown],
					)}
					data-testid={`${testId}-value`}
				>
					{value}
				</div>
			</div>
		) : (
		<>
			<div className="flex items-center gap-2.5">
				{icon ? (
					<span
						aria-hidden="true"
						className={cn(
							"rounded-control flex shrink-0 items-center justify-center [&_svg]:size-4",
							size === "lg" ? "size-7" : "size-6 [&_svg]:size-3.5",
							iconTone[shown],
						)}
					>
						{icon}
					</span>
				) : null}
				<span className="text-caption text-fg-muted truncate font-medium">
					{label}
				</span>
			</div>
			<div
				className={cn(
					"truncate font-semibold tabular-nums",
					size === "lg" ? "text-metric mt-3" : "text-title mt-2",
					valueTone[shown],
				)}
				data-testid={`${testId}-value`}
			>
				{value}
			</div>
			{hint ? (
				<div className="text-caption text-fg-muted mt-1 truncate">{hint}</div>
			) : null}
		</>
	);
	const filled = size === "sm" && emphasis && shown !== "neutral";
	const box = cn(
		"rounded-surface flex min-w-0 flex-col border",
		filled ? fillTone[shown] : "border-line bg-paper",
		size === "lg" ? "px-5 py-4" : "px-4 py-3",
		emphasis &&
			(shown === "danger" || shown === "warning") &&
			cn("border-l-3", ruleTone[shown]),
	);
	if (!href) {
		return (
			<div className={box} data-testid={testId}>
				{body}
			</div>
		);
	}
	return (
		<RACLink
			className={cn(
				box,
				"is-hover:border-line-hover is-hover:bg-rail cursor-pointer transition-colors outline-none",
				"is-focus:outline-2 is-focus:outline-accent is-focus:outline-offset-2",
			)}
			data-testid={testId}
			href={href}
		>
			{body}
		</RACLink>
	);
}

/** A row of StatTiles (2 to 4), 16px apart. */
export function StatStrip({
	children,
	columns = 4,
	...rest
}: {
	children: ReactNode;
	columns?: 2 | 3 | 4;
	"aria-label": string;
	"data-testid": string;
}) {
	return (
		<section
			aria-label={rest["aria-label"]}
			className={cn(
				"grid gap-4",
				columns === 4
					? "grid-cols-4"
					: columns === 3
						? "grid-cols-3"
						: "grid-cols-2",
			)}
			data-testid={rest["data-testid"]}
		>
			{children}
		</section>
	);
}
