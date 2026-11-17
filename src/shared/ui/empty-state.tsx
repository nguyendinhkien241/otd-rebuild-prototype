import type { ReactNode } from "react";
import { cn } from "@/shared/lib/cn";

export interface EmptyStateProps {
	title: string;
	description?: ReactNode;
	/** A button that creates the first record (secondary when the page header already has the primary). */
	action?: ReactNode;
	className?: string;
	"data-testid"?: string;
}

/** Nothing to show: one sentence, a hint, and the way forward. */
export function EmptyState({
	title,
	description,
	action,
	className,
	...rest
}: EmptyStateProps) {
	return (
		<div
			className={cn(
				"flex flex-col items-center px-6 py-16 text-center",
				className,
			)}
			data-testid={rest["data-testid"]}
		>
			<div className="text-fg text-lead font-semibold">{title}</div>
			{description ? (
				<div className="text-body text-fg-muted mt-1.5 max-w-sm">
					{description}
				</div>
			) : null}
			{action ? <div className="mt-5">{action}</div> : null}
		</div>
	);
}
