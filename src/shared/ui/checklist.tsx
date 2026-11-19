"use client";

import { ChevronRight, CircleAlert, CircleCheck } from "lucide-react";
import type { ReactNode } from "react";
import { Link as RACLink } from "react-aria-components";
import { cn } from "@/shared/lib/cn";

export interface ChecklistProps {
	/** Heading of the list, e.g. "Configuration checklist". */
	title: string;
	/** Right of the heading, e.g. "8 of 9 ok". */
	summary?: ReactNode;
	/** ChecklistRow elements. */
	children: ReactNode;
	"data-testid": string;
}

/** A titled list of checklist rows on a 1px hairline surface (v5, Firm Setup overview). */
export function Checklist({
	title,
	summary,
	children,
	...rest
}: ChecklistProps) {
	return (
		<section
			aria-label={title}
			className="rounded-surface border-line bg-paper min-w-0 overflow-hidden border"
			data-testid={rest["data-testid"]}
		>
			<div className="border-line flex items-center justify-between gap-4 border-b px-5 py-3.5">
				<h2 className="text-heading text-fg font-semibold">{title}</h2>
				{summary ? (
					<p className="text-body text-fg-muted tabular-nums">{summary}</p>
				) : null}
			</div>
			<ul>{children}</ul>
		</section>
	);
}

export type ChecklistRowProps = {
	href: string;
	/** "ok": green check · "attention": amber alert, and `note` says why. */
	state: "ok" | "attention";
	/** A lucide icon element that names the item. */
	icon: ReactNode;
	label: string;
	/** One line of figures. */
	summary: ReactNode;
	/** Why the row needs attention (shown as an amber chip before the chevron). */
	note?: ReactNode;
	/** On the link (the whole row). */
	"data-testid": string;
} & { [attr: `data-${string}`]: string | undefined };

/** One row of a Checklist (v5): state icon, item icon and name, a summary of its figures, an optional attention
 *  note and a chevron; the whole row (48px) is one link. `data-row` / `data-<key>` go on the <li>. */
export function ChecklistRow({
	href,
	state,
	icon,
	label,
	summary,
	note,
	...rest
}: ChecklistRowProps) {
	const { "data-testid": testId, ...data } = rest;
	const attention = state === "attention";
	return (
		<li className="border-line border-b last:border-b-0" {...data}>
			<RACLink
				className={cn(
					"grid min-h-12 grid-cols-[1.25rem_13rem_minmax(0,1fr)_auto] items-center gap-4 px-5 py-2.5 outline-none",
					"is-hover:bg-hover cursor-pointer transition-colors",
					"is-focus:outline-2 is-focus:outline-accent is-focus:-outline-offset-2",
				)}
				data-state={state}
				data-testid={testId}
				href={href}
			>
				{attention ? (
					<CircleAlert
						aria-label="Needs attention"
						className="text-warning size-5"
						role="img"
						strokeWidth={1.75}
					/>
				) : (
					<CircleCheck
						aria-label="OK"
						className="text-open size-5"
						role="img"
						strokeWidth={1.75}
					/>
				)}
				<span className="text-body text-fg flex min-w-0 items-center gap-2.5 font-medium">
					<span
						aria-hidden="true"
						className="text-fg-muted flex size-4 shrink-0 items-center justify-center [&_svg]:size-4"
					>
						{icon}
					</span>
					<span className="truncate">{label}</span>
				</span>
				<span className="text-body text-fg-2 min-w-0 truncate">{summary}</span>
				<span className="flex items-center gap-3">
					{attention && note ? (
						<span className="rounded-badge text-caption bg-warning-tint text-warning inline-flex h-6 items-center px-2 font-semibold whitespace-nowrap">
							{note}
						</span>
					) : null}
					<ChevronRight
						aria-hidden="true"
						className="text-fg-muted size-4"
						strokeWidth={1.75}
					/>
				</span>
			</RACLink>
		</li>
	);
}
