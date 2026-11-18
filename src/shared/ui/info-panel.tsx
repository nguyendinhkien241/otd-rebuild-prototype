import type { ReactNode } from "react";
import { cn } from "@/shared/lib/cn";
import { Card } from "./card";

export interface InfoGroup {
	id: string;
	title: string;
	/** Label/value pairs per row inside the group (default 2). */
	columns?: 1 | 2;
	/** DataField children. */
	children: ReactNode;
}

const cols: Record<number, string> = {
	1: "grid-cols-1",
	2: "grid-cols-2",
	3: "grid-cols-3",
};

/** Read-only fields of an entity overview: one 1px bordered card (DESIGN.md §5, ◆B) holding up to 3 titled
 *  groups side by side, divided by vertical hairlines. No right column. Each group `<testid>-<id>`. */
export function InfoPanel({
	groups,
	...rest
}: {
	groups: InfoGroup[];
	"aria-label": string;
	"data-testid": string;
}) {
	const testId = rest["data-testid"];
	const shown = groups.slice(0, 3);
	return (
		<Card
			aria-label={rest["aria-label"]}
			className={cn("grid", cols[shown.length] ?? "grid-cols-3")}
			data-testid={testId}
		>
			{shown.map((g) => (
				<div
					className="border-line min-w-0 border-l px-6 first:border-l-0 first:pl-0 last:pr-0"
					data-testid={`${testId}-${g.id}`}
					key={g.id}
				>
					<h2 className="text-body text-fg mb-4 font-semibold">{g.title}</h2>
					<dl
						className={cn(
							"grid gap-x-6 gap-y-4",
							(g.columns ?? 2) === 1 ? "grid-cols-1" : "grid-cols-2",
						)}
					>
						{g.children}
					</dl>
				</div>
			))}
		</Card>
	);
}

/** One read-only label/value pair. The label is its own text node (word for word the SCR label);
 *  an empty value stays blank. */
export function DataField({
	label,
	children,
	span = 1,
}: {
	label: string;
	children: ReactNode;
	span?: 1 | 2;
}) {
	const empty =
		children === null ||
		children === undefined ||
		children === "" ||
		children === false;
	return (
		<div
			className={cn("flex min-w-0 flex-col gap-1", span === 2 && "col-span-2")}
		>
			<dt className="text-caption text-fg-muted">{label}</dt>
			<dd className="text-body text-fg min-h-5 break-words">
				{empty ? null : children}
			</dd>
		</div>
	);
}
