"use client";

import type { ReactNode } from "react";
import {
	Radio as RACRadio,
	RadioGroup as RACRadioGroup,
	type RadioGroupProps as RACRadioGroupProps,
	type RadioProps as RACRadioProps,
} from "react-aria-components";
import { cn } from "@/shared/lib/cn";
import {
	ariaValidation,
	type FieldBaseProps,
	FieldHelp,
	FieldLabel,
	fieldRootClass,
} from "./field";

export interface RadioGroupProps
	extends Omit<RACRadioGroupProps, "className" | "children" | "style">,
		Omit<FieldBaseProps, "isRequired"> {
	/** Radio children. */
	children: ReactNode;
}

/** 2–4 mutually exclusive choices that should all be visible. Group test id `input-<slug>`;
 *  each Radio `input-<slug>-<value>`. Horizontal by default. */
export function RadioGroup({
	label,
	description,
	error,
	className,
	orientation = "horizontal",
	children,
	...props
}: RadioGroupProps) {
	return (
		<RACRadioGroup
			validationBehavior={ariaValidation}
			{...props}
			className={cn(fieldRootClass, "group", className)}
			isInvalid={Boolean(error) || props.isInvalid}
			orientation={orientation}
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
		</RACRadioGroup>
	);
}

export interface RadioProps
	extends Omit<RACRadioProps, "className" | "children" | "style"> {
	children: ReactNode;
	forceState?: "hover" | "focus";
	"data-testid": string;
}

export function Radio({ children, forceState, ...props }: RadioProps) {
	return (
		<RACRadio
			{...props}
			className="group/radio min-h-control text-body text-fg flex cursor-default items-center gap-2.5 outline-none"
			data-force={forceState}
		>
			<span
				aria-hidden="true"
				className={cn(
					"border-line-strong bg-paper flex size-4 shrink-0 items-center justify-center rounded-full border transition-colors",
					"group-is-hover/radio:border-line-hover",
					"group-data-[selected]/radio:border-primary group-data-[selected]/radio:border-[5px]",
					"group-is-focus/radio:outline-2 group-is-focus/radio:outline-accent group-is-focus/radio:outline-offset-2",
					"group-data-[invalid]/radio:border-danger",
					"group-data-[disabled]/radio:border-line group-data-[disabled]/radio:bg-rail",
				)}
			/>
			<span className="group-data-[disabled]/radio:text-fg-faint">
				{children}
			</span>
		</RACRadio>
	);
}
