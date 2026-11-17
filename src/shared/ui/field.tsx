"use client";

import type { ReactNode } from "react";
import { FieldError, Label, Text } from "react-aria-components";
import { cn } from "@/shared/lib/cn";

/** Props every form field accepts (DESIGN.md §6). */
export interface FieldBaseProps {
	/** Visible label, word for word as in the SCR. */
	label: string;
	isRequired?: boolean;
	/** Error under the field; also marks the field invalid. */
	error?: ReactNode;
	/** Help text under the field. */
	description?: ReactNode;
	className?: string;
	/** On the element the label points to (input, Select button, date group, radio/checkbox group). */
	"data-testid": string;
}

/** Label above the control. The required mark sits outside <label> so the accessible name stays exact. */
export function FieldLabel({
	children,
	isRequired,
}: {
	children: ReactNode;
	isRequired?: boolean;
}) {
	return (
		<div className="flex items-baseline gap-1">
			<Label className="text-caption text-fg-2 font-medium">{children}</Label>
			{isRequired ? (
				<span aria-hidden="true" className="text-caption text-fg-muted">
					*
				</span>
			) : null}
		</div>
	);
}

/** Help text and error text under a field. */
export function FieldHelp({
	description,
	error,
}: {
	description?: ReactNode;
	error?: ReactNode;
}) {
	return (
		<>
			{description ? (
				<Text className="text-caption text-fg-muted" slot="description">
					{description}
				</Text>
			) : null}
			<FieldError className="text-caption text-danger font-medium">
				{error}
			</FieldError>
		</>
	);
}

/** Shared look of every text-like control (input, select trigger, date group). */
export const controlClass = cn(
	"rounded-control border-line-strong bg-paper text-body text-fg w-full border outline-none",
	"transition-[border-color,box-shadow] duration-150",
	"is-hover:border-line-hover",
	"data-[focused]:border-accent data-[focused]:ring-accent/15 data-[focused]:ring-3",
	"data-[focus-within]:border-accent data-[focus-within]:ring-accent/15 data-[focus-within]:ring-3",
	"data-[force~=focus]:border-accent data-[force~=focus]:ring-accent/15 data-[force~=focus]:ring-3",
	"data-[invalid]:border-danger data-[invalid]:ring-danger/15",
	// read-only: the React Aria field root carries data-readonly (the input itself does not)
	"in-data-[readonly]:bg-rail in-data-[readonly]:text-fg-2 in-data-[readonly]:is-hover:border-line-strong",
	"data-[disabled]:border-line data-[disabled]:bg-rail data-[disabled]:text-fg-faint data-[disabled]:cursor-not-allowed",
);

export const fieldRootClass = "flex min-w-0 flex-col gap-1.5";

/** Default validation: the app shows its own errors (`error`), never the browser's. */
export const ariaValidation = "aria" as const;
