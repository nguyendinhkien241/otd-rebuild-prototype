"use client";

import { Search, X } from "lucide-react";
import {
	Input,
	Button as RACButton,
	SearchField as RACSearchField,
	type SearchFieldProps as RACSearchFieldProps,
} from "react-aria-components";
import { cn } from "@/shared/lib/cn";
import { controlClass } from "./field";

export interface SearchFieldProps
	extends Omit<RACSearchFieldProps, "className" | "children" | "style"> {
	/** Accessible name (no visible label); word for word the SCR label of the search row. */
	label: string;
	placeholder?: string;
	className?: string;
	forceState?: "hover" | "focus";
	/** On the input. The clear button gets `<id>-clear`. */
	"data-testid": string;
}

/** Search input with a leading icon and a clear button named "Clear". Esc clears. */
export function SearchField({
	label,
	placeholder,
	className,
	forceState,
	"data-testid": testId,
	...props
}: SearchFieldProps) {
	return (
		<RACSearchField
			{...props}
			aria-label={label}
			className={cn("group relative flex min-w-0 items-center", className)}
		>
			<Search
				aria-hidden="true"
				className="text-fg-muted pointer-events-none absolute left-3 size-4"
				strokeWidth={1.75}
			/>
			<Input
				className={cn(
					controlClass,
					"h-control placeholder:text-fg-muted pr-9 pl-9 [&::-webkit-search-cancel-button]:hidden",
				)}
				data-force={forceState}
				data-testid={testId}
				placeholder={placeholder}
			/>
			<RACButton
				aria-label="Clear"
				className="rounded-badge text-fg-muted is-focus:outline-2 is-focus:outline-accent is-hover:bg-hover is-hover:text-fg absolute right-1.5 flex size-6 items-center justify-center outline-none group-data-[empty]:hidden"
				data-testid={`${testId}-clear`}
			>
				<X aria-hidden="true" className="size-3.5" strokeWidth={1.75} />
			</RACButton>
		</RACSearchField>
	);
}
