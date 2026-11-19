import { cn } from "@/shared/lib/cn";

/** Level of a count: what the number means for the person reading it.
 *  danger: overdue or blocking work · warning: needs attention soon · open: ready or healthy · brand: a headline
 *  count with no urgency · neutral: just a size. */
export type CountTone = "neutral" | "brand" | "open" | "warning" | "danger";

const tones: Record<CountTone, string> = {
	neutral: "bg-subtle text-fg-2",
	brand: "bg-primary-bg text-primary-fg",
	open: "bg-open-tint text-open",
	warning: "bg-warning-tint text-warning",
	danger: "bg-danger-tint text-danger",
};

export interface CountChipProps {
	count: number;
	/** Default "neutral". A zero count always renders neutral: nothing is waiting. */
	tone?: CountTone;
	size?: "sm" | "md";
	/** Words after the number inside the chip, e.g. "overdue" gives "2 overdue". */
	suffix?: string;
	className?: string;
	id?: string;
	"aria-hidden"?: boolean;
	"data-testid"?: string;
}

/** Tinted number of a tab or a block (v5): the fill says the level, the digits stay AA on it. */
export function CountChip({
	count,
	tone = "neutral",
	size = "sm",
	suffix,
	className,
	...rest
}: CountChipProps) {
	const shown = count === 0 ? "neutral" : tone;
	return (
		<span
			aria-hidden={rest["aria-hidden"]}
			className={cn(
				"rounded-badge inline-flex items-center justify-center font-semibold whitespace-nowrap tabular-nums",
				size === "sm"
					? "text-caption h-5 min-w-5 px-1.5"
					: "text-body h-6 min-w-7 px-2",
				tones[shown],
				className,
			)}
			data-testid={rest["data-testid"]}
			data-tone={shown}
			id={rest.id}
		>
			{suffix ? `${count} ${suffix}` : count}
		</span>
	);
}
