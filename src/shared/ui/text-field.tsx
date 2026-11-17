"use client";

import {
	Input,
	TextField as RACTextField,
	type TextFieldProps as RACTextFieldProps,
	TextArea,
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

export interface TextFieldProps
	extends Omit<RACTextFieldProps, "className" | "children" | "style">,
		Omit<FieldBaseProps, "isRequired"> {
	placeholder?: string;
	/** Several lines (textarea). */
	multiline?: boolean;
	rows?: number;
	/** /_kit only. */
	forceState?: "hover" | "focus";
}

/** Text input or textarea; label above, help and error below. Test id on the input itself. */
export function TextField({
	label,
	description,
	error,
	placeholder,
	multiline,
	rows = 3,
	className,
	forceState,
	"data-testid": testId,
	...props
}: TextFieldProps) {
	return (
		<RACTextField
			validationBehavior={ariaValidation}
			{...props}
			className={cn(fieldRootClass, className)}
			isInvalid={Boolean(error) || props.isInvalid}
		>
			<FieldLabel isRequired={props.isRequired}>{label}</FieldLabel>
			{multiline ? (
				<TextArea
					className={cn(
						controlClass,
						"placeholder:text-fg-muted min-h-20 resize-y px-3 py-2",
					)}
					data-force={forceState}
					data-testid={testId}
					placeholder={placeholder}
					rows={rows}
				/>
			) : (
				<Input
					className={cn(
						controlClass,
						"h-control placeholder:text-fg-muted px-3",
					)}
					data-force={forceState}
					data-testid={testId}
					placeholder={placeholder}
				/>
			)}
			<FieldHelp description={description} error={error} />
		</RACTextField>
	);
}
