"use client";

import {
	DateInput,
	TimeField as RACTimeField,
	type TimeFieldProps as RACTimeFieldProps,
	type TimeValue,
} from "react-aria-components";
import { cn } from "@/shared/lib/cn";
import { Segment } from "./calendar";
import {
	ariaValidation,
	controlClass,
	type FieldBaseProps,
	FieldHelp,
	FieldLabel,
	fieldRootClass,
} from "./field";
import { type IncompleteMode, useIncompleteGuard } from "./incomplete-guard";

export interface TimeFieldProps
	extends Omit<
			RACTimeFieldProps<TimeValue>,
			"className" | "children" | "style"
		>,
		Omit<FieldBaseProps, "isRequired"> {
	incomplete?: IncompleteMode;
	forceState?: "hover" | "focus";
}

/** Time of day. Test id on the segment group. Half-empty segments are guarded like DatePicker. */
export function TimeField({
	label,
	description,
	error,
	className,
	forceState,
	incomplete,
	value,
	defaultValue,
	onChange,
	"data-testid": testId,
	...props
}: TimeFieldProps) {
	const guard = useIncompleteGuard({
		value,
		defaultValue,
		onChange,
		isRequired: props.isRequired,
		mode: incomplete,
		label,
	});
	const shownError = error ?? guard.error;
	return (
		<RACTimeField
			key={guard.epoch}
			validationBehavior={ariaValidation}
			{...props}
			className={cn(fieldRootClass, "group", className)}
			isInvalid={Boolean(shownError) || props.isInvalid}
			onChange={guard.onChange}
			value={guard.value as TimeValue | null}
		>
			<FieldLabel isRequired={props.isRequired}>{label}</FieldLabel>
			<DateInput
				className={cn(controlClass, "h-control flex items-center px-3")}
				data-force={forceState}
				data-testid={testId}
				ref={guard.ref}
			>
				{(segment) => <Segment segment={segment} />}
			</DateInput>
			<FieldHelp description={description} error={shownError} />
		</RACTimeField>
	);
}
