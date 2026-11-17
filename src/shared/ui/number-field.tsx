"use client";

import {
	Input,
	NumberField as RACNumberField,
	type NumberFieldProps as RACNumberFieldProps,
} from "react-aria-components";
import { cn } from "@/shared/lib/cn";
import {
	ariaValidation,
	controlClass,
	type FieldBaseProps,
	FieldHelp,
	FieldLabel,
	fieldRootClass,
} from "./field";

/** CAD money format for `formatOptions`: "$1,200.00". */
export const CAD: Intl.NumberFormatOptions = {
	style: "currency",
	currency: "CAD",
	currencyDisplay: "narrowSymbol",
};

export interface NumberFieldProps
	extends Omit<RACNumberFieldProps, "className" | "children" | "style">,
		Omit<FieldBaseProps, "isRequired"> {
	placeholder?: string;
	forceState?: "hover" | "focus";
}

/** Number or money (pass `formatOptions={CAD}`), right aligned with tabular figures; no stepper buttons. */
export function NumberField({
	label,
	description,
	error,
	placeholder,
	className,
	forceState,
	"data-testid": testId,
	...props
}: NumberFieldProps) {
	return (
		<RACNumberField
			validationBehavior={ariaValidation}
			{...props}
			className={cn(fieldRootClass, className)}
			isInvalid={Boolean(error) || props.isInvalid}
		>
			<FieldLabel isRequired={props.isRequired}>{label}</FieldLabel>
			<Input
				className={cn(
					controlClass,
					"h-control placeholder:text-fg-muted px-3 text-right tabular-nums",
				)}
				data-force={forceState}
				data-testid={testId}
				placeholder={placeholder}
			/>
			<FieldHelp description={description} error={error} />
		</RACNumberField>
	);
}
