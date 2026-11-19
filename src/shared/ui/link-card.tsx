"use client";

import { ChevronRight, CircleAlert, Info } from "lucide-react";
import type { ReactNode } from "react";
import { Link as RACLink } from "react-aria-components";
import { cn } from "@/shared/lib/cn";

export interface LinkCardStatus {
	/** "warning": something to fix · "note": a fact worth knowing (e.g. a closed office). */
	tone: "warning" | "note";
	text: string;
}

export interface LinkCardProps {
	href: string;
	/** A lucide icon element that names the section. */
	icon: ReactNode;
	title: string;
	/** The one or two key figures, e.g. "11 active users". Rendered heading size, tabular. */
	figure: ReactNode;
	/** One muted line under the figure, e.g. "1 inactive". */
	detail?: ReactNode;
	/** A line at the foot of the card when something needs attention. */
	status?: LinkCardStatus;
	/** `card-<slug>`. */
	"data-testid": string;
}

/** A section of an overview page (v5): the whole 1px hairline card is one link into the section. Icon and name on
 *  top, the key figure, a muted detail, and a status line when something needs attention. */
export function LinkCard({
	href,
	icon,
	title,
	figure,
	detail,
	status,
	...rest
}: LinkCardProps) {
	const testId = rest["data-testid"];
	return (
		<RACLink
			className={cn(
				"group rounded-surface border-line bg-paper flex min-h-36 min-w-0 cursor-pointer flex-col border px-5 py-4 transition-colors outline-none",
				"is-hover:border-line-hover is-hover:bg-rail",
				"is-focus:outline-2 is-focus:outline-accent is-focus:outline-offset-2",
			)}
			data-testid={testId}
			href={href}
		>
			<div className="flex items-center gap-3">
				<span
					aria-hidden="true"
					className="rounded-control bg-primary-bg text-primary-fg flex size-8 shrink-0 items-center justify-center [&_svg]:size-4"
				>
					{icon}
				</span>
				<span className="text-lead text-fg min-w-0 flex-1 truncate font-semibold">
					{title}
				</span>
				<ChevronRight
					aria-hidden="true"
					className="text-fg-faint group-data-[hovered]:text-fg-2 size-4 shrink-0 transition-colors"
					strokeWidth={1.75}
				/>
			</div>
			<div
				className="text-heading text-fg mt-4 truncate font-semibold tabular-nums"
				data-testid={`${testId}-figure`}
			>
				{figure}
			</div>
			{detail ? (
				<div className="text-body text-fg-muted mt-0.5 truncate tabular-nums">
					{detail}
				</div>
			) : null}
			<div className="flex-1" />
			{status ? (
				<div
					className={cn(
						"text-body border-line mt-3 flex items-center gap-2 border-t pt-3",
						status.tone === "warning" ? "text-warning" : "text-fg-2",
					)}
					data-testid={`${testId}-status`}
				>
					{status.tone === "warning" ? (
						<CircleAlert
							aria-hidden="true"
							className="size-4 shrink-0"
							strokeWidth={1.75}
						/>
					) : (
						<Info
							aria-hidden="true"
							className="text-fg-muted size-4 shrink-0"
							strokeWidth={1.75}
						/>
					)}
					<span className="truncate">{status.text}</span>
				</div>
			) : null}
		</RACLink>
	);
}
