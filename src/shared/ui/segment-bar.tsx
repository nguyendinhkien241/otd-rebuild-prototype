import { cn } from "@/shared/lib/cn";

export interface Segment {
	id: string;
	label: string;
	value: number;
	/** danger: overdue · warning: due now · brand: scheduled later · neutral: no date. */
	tone: "danger" | "warning" | "brand" | "neutral";
}

const fills: Record<Segment["tone"], string> = {
	danger: "bg-danger",
	warning: "bg-warning-mark",
	brand: "bg-brand",
	neutral: "bg-line-strong",
};

/** One horizontal bar split into segments by share (v5), with a two-column legend under it (dot, label, count).
 *  Each legend item `<testid>-<id>`. The bar is decoration; the legend carries the numbers. */
export function SegmentBar({
	segments,
	...rest
}: {
	segments: Segment[];
	"aria-label": string;
	"data-testid": string;
}) {
	const total = segments.reduce((s, x) => s + x.value, 0);
	const testId = rest["data-testid"];
	return (
		<div data-testid={testId}>
			<div
				aria-hidden="true"
				className="bg-subtle flex h-2 w-full gap-0.5 overflow-hidden rounded-full"
			>
				{total > 0
					? segments
							.filter((s) => s.value > 0)
							.map((s) => (
								<div
									className={cn("h-full", fills[s.tone])}
									key={s.id}
									style={{ flexGrow: s.value, flexBasis: 0 }}
								/>
							))
					: null}
			</div>
			<ul
				aria-label={rest["aria-label"]}
				className="mt-3 grid grid-cols-2 gap-x-6 gap-y-1"
			>
				{segments.map((s) => (
					<li
						className="text-body text-fg-2 flex items-center gap-2"
						data-testid={`${testId}-${s.id}`}
						data-value={s.value}
						key={s.id}
					>
						<span
							aria-hidden="true"
							className={cn("size-2 shrink-0 rounded-full", fills[s.tone])}
						/>
						<span className="min-w-0 truncate">{s.label}</span>
						<span className="text-fg ml-auto font-medium tabular-nums">
							{s.value}
						</span>
					</li>
				))}
			</ul>
		</div>
	);
}
