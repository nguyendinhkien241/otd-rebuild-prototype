"use client";

import {
	DateInput,
	type DateValue,
	Group,
	DatePicker as RACDatePicker,
	type DatePickerProps as RACDatePickerProps,
} from "react-aria-components";
import { cn } from "@/shared/lib/cn";
import { CalendarButton, CalendarPopover, Segment } from "./calendar";
import {
	ariaValidation,
	controlClass,
	type FieldBaseProps,
	FieldHelp,
	FieldLabel,
	fieldRootClass,
} from "./field";
import { type IncompleteMode, useIncompleteGuard } from "./incomplete-guard";

export interface DatePickerProps
	extends Omit<
			RACDatePickerProps<DateValue>,
			"className" | "children" | "style"
		>,
		Omit<FieldBaseProps, "isRequired"> {
	/** Optional field left half empty: put the last value back ("revert", default) or empty it ("clear"). */
	incomplete?: IncompleteMode;
	forceState?: "hover" | "focus";
}

/** Date (or date and time with `granularity="minute"`) with a calendar popover.
 *  Test id on the segment group (what the label names); calendar button `<id>-open`.
 *  Leaving some segments empty: required → MSG_GLOBAL_E31 at the field; optional → revert or clear. */
export function DatePicker({
	label,
	description,
	error,
	className,
	forceState,
	incomplete,
	value,
	defaultValue,
	onChange,
	onOpenChange,
	"data-testid": testId,
	...props
}: DatePickerProps) {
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
		<RACDatePicker
			key={guard.epoch}
			validationBehavior={ariaValidation}
			{...props}
			className={cn(fieldRootClass, "group", className)}
			isInvalid={Boolean(shownError) || props.isInvalid}
			onChange={guard.onChange}
			onOpenChange={(open) => {
				guard.onOpenChange(open);
				onOpenChange?.(open);
			}}
			value={guard.value as DateValue | null}
		>
			<FieldLabel isRequired={props.isRequired}>{label}</FieldLabel>
			<Group
				className={cn(controlClass, "h-control flex items-center pr-1 pl-3")}
				data-force={forceState}
				data-testid={testId}
				ref={guard.ref}
			>
				<DateInput className="flex flex-1 items-center">
					{(segment) => <Segment segment={segment} />}
				</DateInput>
				<CalendarButton testId={testId} />
			</Group>
			<FieldHelp description={description} error={shownError} />
			<CalendarPopover testId={testId} />
		</RACDatePicker>
	);
}
