"use client";

import type { ReactNode } from "react";
import { cn } from "@/shared/lib/cn";
import { Link } from "./link";

export interface SummaryItem {
	id: string;
	label: string;
	value: ReactNode;
	tone?: "default" | "success" | "warning" | "danger";
	/** Caption under the value, at most 2 lines (full text in the tooltip). */
	hint?: string;
	/** Makes the value a link (e.g. to the list behind a count). */
	href?: string;
}

const tones: Record<NonNullable<SummaryItem["tone"]>, string> = {
	default: "text-fg",
	success: "text-open",
	warning: "text-warning",
	danger: "text-danger",
};

const cols: Record<number, string> = {
	1: "grid-cols-1",
	2: "grid-cols-2",
	3: "grid-cols-3",
	4: "grid-cols-4",
};

/** Ledger strip of an entity overview: up to 4 large tabular figures between two hairlines,
 *  divided by vertical hairlines. No cards. Each cell `<testid>-<id>`. An empty value stays blank. */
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
			className={cn(
				"border-line -mx-3 grid border-y",
				cols[shown.length] ?? "grid-cols-4",
			)}
			data-testid={testId}
		>
			{shown.map((it) => (
				<div
					className="border-line flex min-w-0 flex-col gap-1 border-l px-6 py-5 first:border-l-0 first:pl-3"
					data-testid={`${testId}-${it.id}`}
					key={it.id}
				>
					<dt className="text-caption text-fg-muted font-medium">{it.label}</dt>
					<dd
						className={cn(
							"text-metric min-h-9 truncate font-medium tabular-nums",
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
				</div>
			))}
		</dl>
	);
}
