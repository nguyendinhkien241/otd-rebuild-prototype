import type { ReactNode } from "react";
import { cn } from "@/shared/lib/cn";

export type BadgeTone = "neutral" | "open" | "closed" | "danger" | "warning";

const tones: Record<BadgeTone, string> = {
	neutral: "border-line bg-subtle text-fg-2",
	open: "border-open-line bg-open-bg text-open",
	closed: "border-closed-line bg-closed-bg text-closed",
	danger: "border-danger-line bg-danger-bg text-danger",
	warning: "border-warning-line bg-warning-bg text-warning",
};

export interface BadgeProps {
	/** neutral · open (moss) · closed (grey) · danger · warning. Colour carries meaning only. */
	tone?: BadgeTone;
	children: ReactNode;
	className?: string;
	"data-testid"?: string;
}

/** Status label: 4px corners, desaturated, the text carries the meaning (no decorative dot). */
export function Badge({
	tone = "neutral",
	children,
	className,
	...rest
}: BadgeProps) {
	return (
		<span
			className={cn(
				"rounded-badge text-caption inline-flex h-6 items-center border px-2 font-medium whitespace-nowrap",
				tones[tone],
				className,
			)}
			data-testid={rest["data-testid"]}
			data-tone={tone}
		>
			{children}
		</span>
	);
}
