"use client";

import { ChevronDown } from "lucide-react";
import {
	ListBox,
	Popover,
	Button as RACButton,
	Select as RACSelect,
	type SelectProps as RACSelectProps,
	SelectValue,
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
import { OptionRow, popoverClass, type SelectOption } from "./options";

export interface SelectProps
	extends Omit<
			RACSelectProps<SelectOption>,
			"className" | "children" | "style" | "selectionMode"
		>,
		Omit<FieldBaseProps, "isRequired"> {
	options: SelectOption[];
	forceState?: "hover" | "focus";
}

export const triggerClass = cn(
	controlClass,
	"h-control flex items-center gap-2 pr-2 pl-3 text-left",
	"is-focus:border-accent is-focus:ring-3 is-focus:ring-accent/15 data-[pressed]:border-accent",
	"group-data-[invalid]:border-danger group-data-[disabled]:border-line group-data-[disabled]:bg-rail group-data-[disabled]:text-fg-faint group-data-[disabled]:cursor-not-allowed",
);

/** Single choice from a short list (up to about 10). Test id on the trigger button; the list is `<id>-list`.
 *  The trigger shows the chosen label only. */
export function Select({
	label,
	options,
	description,
	error,
	className,
	placeholder = "Select",
	forceState,
	"data-testid": testId,
	...props
}: SelectProps) {
	return (
		<RACSelect
			validationBehavior={ariaValidation}
			{...props}
			className={cn(fieldRootClass, "group", className)}
			isInvalid={Boolean(error) || props.isInvalid}
			placeholder={placeholder}
		>
			<FieldLabel isRequired={props.isRequired}>{label}</FieldLabel>
			<RACButton
				className={triggerClass}
				data-force={forceState}
				data-testid={testId}
			>
				<SelectValue className="data-[placeholder]:text-fg-muted min-w-0 flex-1 truncate">
					{({ selectedText, isPlaceholder }) =>
						isPlaceholder ? placeholder : selectedText
					}
				</SelectValue>
				<ChevronDown
					aria-hidden="true"
					className="text-fg-muted size-4 shrink-0"
					strokeWidth={1.75}
				/>
			</RACButton>
			<FieldHelp description={description} error={error} />
			<Popover className={popoverClass} offset={4}>
				<ListBox
					className="outline-none"
					data-testid={`${testId}-list`}
					items={options}
				>
					{(o) => <OptionRow option={o} />}
				</ListBox>
			</Popover>
		</RACSelect>
	);
}
