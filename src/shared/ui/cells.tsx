import type { ReactNode } from "react";
import { cn } from "@/shared/lib/cn";
import { formatDate, formatMoney } from "@/shared/lib/format";

/** Money cell: CAD, tabular; `owing` and > 0 paints it danger. Empty stays empty. Use in a column with `align: "right"`. */
export function MoneyCell({
	value,
	owing,
}: {
	value: number | null | undefined;
	owing?: boolean;
}) {
	if (value === null || value === undefined) return <span />;
	return (
		<span
			className={cn(
				"tabular-nums",
				owing && value > 0 ? "text-danger font-medium" : "text-fg",
			)}
		>
			{formatMoney(value)}
		</span>
	);
}

/** Date cell ("Nov 24, 2026"), tabular; `overdue` paints it danger. Empty stays empty. */
export function DateCell({
	value,
	overdue,
}: {
	value: string | null | undefined;
	overdue?: boolean;
}) {
	if (!value) return <span />;
	return (
		<span
			className={cn(
				"tabular-nums",
				overdue ? "text-danger font-medium" : "text-fg",
			)}
		>
			{formatDate(value)}
		</span>
	);
}

/** Identifier the user checks character by character (File #, Closed File #, POT #): Geist Mono. */
export function Mono({ children }: { children: ReactNode }) {
	return <span className="font-mono tabular-nums">{children}</span>;
}
