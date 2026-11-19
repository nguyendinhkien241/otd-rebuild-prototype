import { cn } from "@/shared/lib/cn";

export interface ColumnDatum {
	id: string;
	/** Short label under the column (e.g. "Thu"). */
	label: string;
	/** Second label line (e.g. "20"). */
	sublabel?: string;
	value: number;
	/** Read by screen readers for the column, e.g. "Thursday, Nov 20: 3 tickets". */
	description: string;
	/** Stronger column and bold label (e.g. today). */
	emphasis?: boolean;
}

/** Column chart drawn with divs (no chart library), v5: brand-green columns (the emphasised one in the deep
 *  primary green), the value above each column, labels below on a hairline. A zero keeps its place with a 2px
 *  stub. Each column `<testid>-<id>` carries a screen reader sentence. */
export function ColumnChart({
	data,
	height = 120,
	...rest
}: {
	data: ColumnDatum[];
	/** Height of the column area in px (value label included). */
	height?: number;
	"aria-label": string;
	"data-testid": string;
}) {
	const max = Math.max(1, ...data.map((d) => d.value));
	const testId = rest["data-testid"];
	return (
		<figure
			aria-label={rest["aria-label"]}
			className="m-0 min-w-0"
			data-testid={testId}
		>
			<ol
				className="grid items-end gap-1"
				style={{
					gridTemplateColumns: `repeat(${data.length}, minmax(0, 1fr))`,
				}}
			>
				{data.map((d) => (
					<li
						className="flex min-w-0 flex-col items-center"
						data-testid={`${testId}-${d.id}`}
						data-value={d.value}
						key={d.id}
					>
						<span className="sr-only">{d.description}</span>
						<div
							aria-hidden="true"
							className="flex w-full flex-col items-center justify-end"
							style={{ height }}
						>
							<span
								className={cn(
									"text-caption mb-1 tabular-nums",
									d.value > 0 ? "text-fg-2 font-medium" : "text-fg-faint",
								)}
							>
								{d.value}
							</span>
							<div
								className={cn(
									"rounded-t-badge w-full max-w-7",
									d.value > 0
										? d.emphasis
											? "bg-primary"
											: "bg-brand/55"
										: "bg-line-strong",
								)}
								style={{
									height:
										d.value > 0
											? `${Math.max(6, (d.value / max) * (height - 22))}px`
											: "2px",
								}}
							/>
						</div>
						<div
							aria-hidden="true"
							className={cn(
								"border-line flex w-full flex-col items-center border-t pt-1.5 leading-tight",
								d.emphasis ? "text-fg font-semibold" : "text-fg-muted",
							)}
						>
							<span className="text-caption">{d.label}</span>
							{d.sublabel ? (
								<span className="text-caption tabular-nums">{d.sublabel}</span>
							) : null}
						</div>
					</li>
				))}
			</ol>
		</figure>
	);
}
