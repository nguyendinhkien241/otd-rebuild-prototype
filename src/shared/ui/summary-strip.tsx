"use client";

import type { ReactNode } from "react";
import { cn } from "@/shared/lib/cn";
import { Card } from "./card";
import { Link } from "./link";

export interface SummaryItem {
	id: string;
	label: string;
	value: ReactNode;
	/** Level of the figure: tints the number and the icon box. "default" and "neutral" are the same. */
	tone?: "default" | "neutral" | "brand" | "success" | "warning" | "danger";
	/** A lucide icon element that names the figure, shown in a 32px box left of the label. */
	icon?: ReactNode;
	/** Force the figure size: "figure" (metric) or "text" (heading). Default: a plain string with no digit
	 *  (e.g. "Email", "Not sent", "Up to date") is text, anything else is a figure. */
	valueKind?: "figure" | "text";
	/** Caption under the value, at most 2 lines (full text in the tooltip). */
	hint?: string;
	/** Makes the value a link (e.g. to the list behind a count). */
	href?: string;
}

const tones: Record<NonNullable<SummaryItem["tone"]>, string> = {
	default: "text-fg",
	neutral: "text-fg",
	brand: "text-primary-fg",
	success: "text-open",
	warning: "text-warning",
	danger: "text-danger",
};
const iconTones: Record<NonNullable<SummaryItem["tone"]>, string> = {
	default: "bg-subtle text-fg-2",
	neutral: "bg-subtle text-fg-2",
	brand: "bg-primary-bg text-primary-fg",
	success: "bg-open-tint text-open",
	warning: "bg-warning-bg text-warning",
	danger: "bg-danger-bg text-danger",
};

function isText(it: SummaryItem): boolean {
	if (it.valueKind) return it.valueKind === "text";
	return (
		typeof it.value === "string" && it.value !== "" && !/\d/.test(it.value)
	);
}

const cols: Record<number, string> = {
	1: "grid-cols-1",
	2: "grid-cols-2",
	3: "grid-cols-3",
	4: "grid-cols-4",
};

/** Summary strip of an entity overview: up to 4 separate 1px bordered cards (16px apart), each with a
 *  caption label and a large tabular figure (DESIGN.md §5, ◆B). Each cell `<testid>-<id>`. An empty value stays blank. */
export function SummaryStrip({
	items,
	...rest
}: {
	items: SummaryItem[];
	"data-testid": string;
}) {
	const testId = rest["data-testid"];
	const shown = items.slice(0, 4);
	return (
		<dl
			className={cn("grid gap-4", cols[shown.length] ?? "grid-cols-4")}
			data-testid={testId}
		>
			{shown.map((it) => (
				<Card
					className="flex flex-col gap-1 p-5"
					data-testid={`${testId}-${it.id}`}
					key={it.id}
					padding="none"
				>
					<div className="flex items-center gap-2.5">
						{it.icon ? (
							<span
								aria-hidden="true"
								className={cn(
									"rounded-control flex size-8 shrink-0 items-center justify-center [&_svg]:size-4",
									iconTones[it.tone ?? "default"],
								)}
							>
								{it.icon}
							</span>
						) : null}
						<dt className="text-caption text-fg-muted truncate font-medium">
							{it.label}
						</dt>
					</div>
					<dd
						className={cn(
							"min-h-9 truncate font-medium tabular-nums",
							isText(it) ? "text-heading flex items-center" : "text-metric",
							tones[it.tone ?? "default"],
						)}
					>
						{it.href ? (
							<Link
								className="is-hover:text-current text-current"
								data-testid={`${testId}-${it.id}-link`}
								href={it.href}
								tone="plain"
							>
								{it.value}
							</Link>
						) : (
							it.value
						)}
					</dd>
					{it.hint ? (
						<dd
							className="text-caption text-fg-muted line-clamp-2"
							title={it.hint}
						>
							{it.hint}
						</dd>
					) : null}
				</Card>
			))}
		</dl>
	);
}
