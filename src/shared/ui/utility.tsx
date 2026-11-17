"use client";

import { LoaderCircle } from "lucide-react";
import { Separator as RACSeparator } from "react-aria-components";
import { cn } from "@/shared/lib/cn";

/** Initials in a circle (signed-in user, assignees). */
export function Avatar({
	name,
	size = "md",
}: {
	name: string;
	size?: "sm" | "md";
}) {
	const initials = name
		.split(/\s+/)
		.filter(Boolean)
		.slice(0, 2)
		.map((p) => p[0]?.toUpperCase() ?? "")
		.join("");
	return (
		<span
			aria-hidden="true"
			className={cn(
				"bg-subtle text-fg-2 flex shrink-0 items-center justify-center rounded-full font-semibold",
				size === "sm" ? "text-caption size-6" : "text-caption size-8",
			)}
		>
			{initials}
		</span>
	);
}

/** Working indicator. Give it a label when it is the only sign of progress. */
export function Spinner({
	label = "Loading",
	className,
}: {
	label?: string;
	className?: string;
}) {
	return (
		<span
			className={cn(
				"text-body text-fg-muted inline-flex items-center gap-2",
				className,
			)}
			role="status"
		>
			<LoaderCircle
				aria-hidden="true"
				className="size-4 animate-spin"
				strokeWidth={1.75}
			/>
			<span className="sr-only">{label}</span>
		</span>
	);
}

/** Placeholder bar while content loads. Width via className (e.g. "w-40"). */
export function Skeleton({ className }: { className?: string }) {
	return (
		<span
			aria-hidden="true"
			className={cn(
				"rounded-badge bg-subtle block h-3 animate-pulse",
				className,
			)}
		/>
	);
}

/** Hairline between groups. */
export function Separator({
	orientation = "horizontal",
	className,
}: {
	orientation?: "horizontal" | "vertical";
	className?: string;
}) {
	return (
		<RACSeparator
			className={cn(
				"border-0",
				orientation === "vertical" ? "h-full w-px self-stretch" : "h-px w-full",
				"bg-line",
				className,
			)}
			orientation={orientation}
		/>
	);
}
