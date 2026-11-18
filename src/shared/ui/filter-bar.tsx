import type { ReactNode } from "react";

export interface FilterBarProps {
	/** `pnl-<slug>-filters`. */
	"data-testid": string;
	/** Accessible name of the group (default "Filters"). */
	"aria-label"?: string;
	/** Filter fields (Select, DateRangePicker, ComboBox, Checkbox): each one 256px wide. */
	children: ReactNode;
}

/** Row of several filters right above a list's DataTable (DESIGN.md §5 "Bộ lọc"): fields side by side, bottom-aligned,
 *  wrapping on narrow screens, no card. One filter next to the tabs or search goes in `toolbarStart` instead. */
export function FilterBar({ children, ...rest }: FilterBarProps) {
	return (
		<fieldset
			aria-label={rest["aria-label"] ?? "Filters"}
			className="flex min-w-0 shrink-0 flex-wrap items-end gap-x-4 gap-y-3 pb-4 *:w-64"
			data-testid={rest["data-testid"]}
		>
			{children}
		</fieldset>
	);
}
