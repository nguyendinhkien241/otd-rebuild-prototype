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
	type FieldBaseProps,
	FieldHelp,
	FieldLabel,
	fieldRootClass,
} from "./field";
import { OptionRow, popoverClass, type SelectOption } from "./options";
import { triggerClass } from "./select";

export interface MultiSelectProps
	extends Omit<
			RACSelectProps<SelectOption, "multiple">,
			"className" | "children" | "style" | "selectionMode"
		>,
		Omit<FieldBaseProps, "isRequired"> {
	options: SelectOption[];
	forceState?: "hover" | "focus";
}

/** Several choices from a list (use CheckboxGroup under 6 options). The trigger lists the chosen labels.
 *  Test id on the trigger; the list is `<id>-list`. */
export function MultiSelect({
	label,
	options,
	description,
	error,
	className,
	placeholder = "Select",
	forceState,
	"data-testid": testId,
	...props
}: MultiSelectProps) {
	return (
		<RACSelect
			validationBehavior={ariaValidation}
			{...props}
			className={cn(fieldRootClass, "group", className)}
			isInvalid={Boolean(error) || props.isInvalid}
			placeholder={placeholder}
			selectionMode="multiple"
		>
			<FieldLabel isRequired={props.isRequired}>{label}</FieldLabel>
			<RACButton
				className={triggerClass}
				data-force={forceState}
				data-testid={testId}
			>
				<SelectValue className="data-[placeholder]:text-fg-muted min-w-0 flex-1 truncate">
					{({ isPlaceholder, state }) => {
						if (isPlaceholder) return placeholder;
						// Labels from the live selection (selectedItems carries no value when the list is closed)
						const keys = new Set(
							[...state.selectionManager.selectedKeys].map(String),
						);
						return options
							.filter((o) => keys.has(String(o.id)))
							.map((o) => o.label)
							.join(", ");
					}}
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
