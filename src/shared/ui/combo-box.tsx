"use client";

import { ChevronDown } from "lucide-react";
import {
	Input,
	ListBox,
	Popover,
	Button as RACButton,
	ComboBox as RACComboBox,
	type ComboBoxProps as RACComboBoxProps,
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

export interface ComboBoxProps
	extends Omit<
			RACComboBoxProps<SelectOption>,
			"className" | "children" | "style" | "items" | "defaultItems"
		>,
		Omit<FieldBaseProps, "isRequired"> {
	options: SelectOption[];
	placeholder?: string;
	forceState?: "hover" | "focus";
}

/** Type to filter a long list (Client, Court, Officer, Offence). Test id on the input; toggle `<id>-open`; list `<id>-list`. */
export function ComboBox({
	label,
	options,
	description,
	error,
	placeholder,
	className,
	forceState,
	"data-testid": testId,
	...props
}: ComboBoxProps) {
	return (
		<RACComboBox
			menuTrigger="focus"
			validationBehavior={ariaValidation}
			{...props}
			className={cn(fieldRootClass, "group", className)}
			defaultItems={options}
			isInvalid={Boolean(error) || props.isInvalid}
		>
			<FieldLabel isRequired={props.isRequired}>{label}</FieldLabel>
			<div className="relative flex items-center">
				<Input
					className={cn(
						controlClass,
						"h-control placeholder:text-fg-muted pr-9 pl-3",
					)}
					data-force={forceState}
					data-testid={testId}
					placeholder={placeholder}
				/>
				{props.isDisabled || props.isReadOnly ? (
					// nothing to open: no dead (disabled) button, just the affordance when disabled
					props.isDisabled ? (
						<ChevronDown
							aria-hidden="true"
							className="text-fg-faint pointer-events-none absolute right-2.5 size-4"
							strokeWidth={1.75}
						/>
					) : null
				) : (
					<RACButton
						aria-label="Show options"
						className="rounded-badge text-fg-muted is-focus:outline-2 is-focus:outline-accent is-hover:bg-hover absolute right-1 flex size-7 items-center justify-center outline-none"
						data-testid={`${testId}-open`}
					>
						<ChevronDown
							aria-hidden="true"
							className="size-4"
							strokeWidth={1.75}
						/>
					</RACButton>
				)}
			</div>
			<FieldHelp description={description} error={error} />
			<Popover className={popoverClass} offset={4}>
				<ListBox
					className="outline-none"
					data-testid={`${testId}-list`}
					renderEmptyState={() => (
						<div className="text-body text-fg-muted px-2.5 py-2">
							No matches
						</div>
					)}
				>
					{(o: SelectOption) => <OptionRow option={o} />}
				</ListBox>
			</Popover>
		</RACComboBox>
	);
}
