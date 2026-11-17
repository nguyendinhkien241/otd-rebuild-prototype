"use client";

import { Check } from "lucide-react";
import { ListBoxItem } from "react-aria-components";

/** One choice of Select, MultiSelect or ComboBox. */
export interface SelectOption {
	id: string;
	label: string;
	/** Muted text after the label (e.g. a badge number). */
	hint?: string;
	isDisabled?: boolean;
}

export const popoverClass =
	"max-h-72 min-w-(--trigger-width) overflow-auto rounded-control border border-line bg-paper p-1 shadow-popover outline-none";

const optionClass =
	"group flex min-h-menu-item cursor-default items-center gap-2 rounded-badge px-2.5 py-1 text-body text-fg outline-none data-[focused]:bg-hover data-[disabled]:text-fg-faint data-[selected]:font-medium";

/** Option row: label, optional hint, check mark when selected. */
export function OptionRow({ option }: { option: SelectOption }) {
	return (
		<ListBoxItem
			className={optionClass}
			id={option.id}
			isDisabled={option.isDisabled}
			textValue={option.label}
		>
			<span className="min-w-0 flex-1 truncate">
				{option.label}
				{option.hint ? (
					<span className="text-fg-muted ml-2 tabular-nums">{option.hint}</span>
				) : null}
			</span>
			<Check
				aria-hidden="true"
				className="text-fg invisible size-4 group-data-[selected]:visible"
				strokeWidth={2}
			/>
		</ListBoxItem>
	);
}
