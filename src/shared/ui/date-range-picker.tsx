"use client";

import {
	DateInput,
	type DateValue,
	Group,
	DateRangePicker as RACDateRangePicker,
	type DateRangePickerProps as RACDateRangePickerProps,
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

type RangeValue = NonNullable<RACDateRangePickerProps<DateValue>["value"]>;

export interface DateRangePickerProps
	extends Omit<
			RACDateRangePickerProps<DateValue>,
			"className" | "children" | "style"
		>,
		Omit<FieldBaseProps, "isRequired"> {
	incomplete?: IncompleteMode;
	forceState?: "hover" | "focus";
}

/** Start and end date in one group, with a range calendar. Test id on the group; calendar button `<id>-open`. */
export function DateRangePicker({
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
}: DateRangePickerProps) {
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
		<RACDateRangePicker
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
			value={guard.value as RangeValue | null}
		>
			<FieldLabel isRequired={props.isRequired}>{label}</FieldLabel>
			<Group
				className={cn(
					controlClass,
					"h-control flex items-center gap-1 pr-1 pl-3",
				)}
				data-force={forceState}
				data-testid={testId}
				ref={guard.ref}
			>
				<DateInput className="flex items-center" slot="start">
					{(segment) => <Segment segment={segment} />}
				</DateInput>
				<span aria-hidden="true" className="text-fg-muted px-1">
					to
				</span>
				<DateInput className="flex flex-1 items-center" slot="end">
					{(segment) => <Segment segment={segment} />}
				</DateInput>
				<CalendarButton testId={testId} />
			</Group>
			<FieldHelp description={description} error={shownError} />
			<CalendarPopover range testId={testId} />
		</RACDateRangePicker>
	);
}
