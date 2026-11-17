"use client";

import type { ReactNode } from "react";
import { Button, type ButtonProps } from "./button";
import { Tooltip } from "./tooltip";

export interface IconButtonProps
	extends Omit<ButtonProps, "children" | "size" | "aria-label"> {
	/** Accessible name and tooltip text. */
	label: string;
	/** A lucide icon element, e.g. `<Ellipsis />`; sized to 16px. */
	icon: ReactNode;
	/** md 36×36 (default) · sm 32×32. */
	size?: "md" | "sm";
	/** Hide the tooltip (e.g. when the name is already visible next to the button). */
	hideTooltip?: boolean;
}

/** Square icon-only button with a tooltip. Default variant "ghost". */
export function IconButton({
	label,
	icon,
	size = "md",
	variant = "ghost",
	hideTooltip,
	...props
}: IconButtonProps) {
	const button = (
		<Button
			{...props}
			aria-label={label}
			size={size === "sm" ? "icon-sm" : "icon"}
			variant={variant}
		>
			<span
				aria-hidden="true"
				className="flex items-center justify-center [&_svg]:size-4"
			>
				{icon}
			</span>
		</Button>
	);
	// A disabled button explains itself through disabledReason (title); React Aria tooltips do not open on disabled elements.
	if (hideTooltip || props.isDisabled) return button;
	return <Tooltip content={label}>{button}</Tooltip>;
}
