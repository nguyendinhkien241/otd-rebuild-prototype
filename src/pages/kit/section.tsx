import type { ReactNode } from "react";
import { cn } from "@/shared/lib/cn";

/** One chapter of /_kit: anchor id, heading, short note, hairline above. */
export function KitSection({
	id,
	title,
	note,
	children,
}: {
	id: string;
	title: string;
	note?: string;
	children: ReactNode;
}) {
	return (
		<section
			className="border-line scroll-mt-4 border-t pt-8 pb-12"
			data-testid={`pnl-${id}`}
			id={id}
		>
			<div className="mb-6">
				<h2 className="text-fg text-heading font-semibold">{title}</h2>
				{note ? (
					<p className="text-body text-fg-muted mt-1 max-w-3xl">{note}</p>
				) : null}
			</div>
			{children}
		</section>
	);
}

/** Small caption above a specimen. */
export function Specimen({
	label,
	children,
	className,
}: {
	label: string;
	children: ReactNode;
	className?: string;
}) {
	return (
		<div className={cn("min-w-0", className)}>
			<div className="text-caption text-fg-muted mb-2">{label}</div>
			{children}
		</div>
	);
}

/** Label of a "pattern" sample (a whole screen shown inside the kit). */
export function PatternNote({ children }: { children: ReactNode }) {
	return <p className="text-caption text-fg-muted mb-2">{children}</p>;
}
