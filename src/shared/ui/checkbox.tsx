"use client";

import { Check, Minus } from "lucide-react";
import type { ReactNode } from "react";
import {
	Checkbox as RACCheckbox,
	CheckboxGroup as RACCheckboxGroup,
	type CheckboxGroupProps as RACCheckboxGroupProps,
	type CheckboxProps as RACCheckboxProps,
} from "react-aria-components";
import { cn } from "@/shared/lib/cn";
import {
	ariaValidation,
	type FieldBaseProps,
	FieldHelp,
	FieldLabel,
	fieldRootClass,
} from "./field";

/** The 16px box itself (also used by DataTable selection). */
export function CheckboxBox() {
	return (
		<span
			aria-hidden="true"
			className={cn(
				"rounded-badge border-line-strong bg-paper flex size-4 shrink-0 items-center justify-center border transition-colors",
				"group-is-hover:border-line-hover",
				"group-data-[indeterminate]:border-primary group-data-[selected]:border-primary group-data-[indeterminate]:bg-primary group-data-[selected]:bg-primary",
				"group-is-focus:outline-2 group-is-focus:outline-accent group-is-focus:outline-offset-2",
				"group-data-[invalid]:border-danger",
				"group-data-[disabled]:border-line group-data-[disabled]:bg-rail",
			)}
		>
			<Check
				className="text-on-primary hidden size-3 group-data-[indeterminate]:hidden group-data-[selected]:block"
				strokeWidth={3}
			/>
			<Minus
				className="text-on-primary hidden size-3 group-data-[indeterminate]:block"
				strokeWidth={3}
			/>
		</span>
	);
}

export interface CheckboxProps
	extends Omit<RACCheckboxProps, "className" | "children" | "style"> {
	/** The visible label (Yes/No field of a form). */
	children: ReactNode;
	className?: string;
	forceState?: "hover" | "focus";
	/** On the <label> root (the hidden input is an internal part). */
	"data-testid": string;
}

/** Yes/No in a form (DESIGN.md §5). */
export function Checkbox({
	children,
	className,
	forceState,
	...props
}: CheckboxProps) {
	return (
		<RACCheckbox
			{...props}
			className={cn(
				"group min-h-control text-body text-fg flex cursor-default items-center gap-2.5 outline-none",
				className,
			)}
			data-force={forceState}
		>
			<CheckboxBox />
			<span className="group-data-[disabled]:text-fg-faint">{children}</span>
		</RACCheckbox>
	);
}

export interface CheckboxGroupProps
	extends Omit<RACCheckboxGroupProps, "className" | "children" | "style">,
		Omit<FieldBaseProps, "isRequired"> {
	/** Checkbox children; each option `data-testid="<group-id>-<value>"`. */
	children: ReactNode;
	orientation?: "horizontal" | "vertical";
}

/** Several choices from fewer than 6 options. Group test id `input-<slug>`, each option `input-<slug>-<value>`. */
export function CheckboxGroup({
	label,
	description,
	error,
	className,
	orientation = "vertical",
	children,
	...props
}: CheckboxGroupProps) {
	return (
		<RACCheckboxGroup
			validationBehavior={ariaValidation}
			{...props}
			className={cn(fieldRootClass, className)}
			isInvalid={Boolean(error) || props.isInvalid}
		>
			<FieldLabel isRequired={props.isRequired}>{label}</FieldLabel>
			<div
				className={cn(
					"flex",
					orientation === "horizontal"
						? "flex-row flex-wrap gap-x-6"
						: "flex-col",
				)}
			>
				{children}
			</div>
			<FieldHelp description={description} error={error} />
		</RACCheckboxGroup>
	);
}
