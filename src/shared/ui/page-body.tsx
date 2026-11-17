import type { ReactNode } from "react";
import { cn } from "@/shared/lib/cn";

export interface PageBodyProps {
	children: ReactNode;
	/** List pages: fill the height of <main> so the table scrolls inside (pair with DataTable `fillHeight`). */
	fill?: boolean;
	className?: string;
	/** `page-<slug>`: the page root. */
	"data-testid"?: string;
}

/** Page content with the 32px side margins of DESIGN.md §4. Every page renders inside one PageBody. */
export function PageBody({
	children,
	fill,
	className,
	...rest
}: PageBodyProps) {
	return (
		<div
			className={cn(
				"px-page",
				fill ? "flex h-full min-h-0 flex-col pb-4" : "pb-12",
				className,
			)}
			data-testid={rest["data-testid"]}
		>
			{children}
		</div>
	);
}
