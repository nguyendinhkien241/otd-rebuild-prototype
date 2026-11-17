"use client";

import type { ReactNode } from "react";
import {
	Dialog,
	DialogTrigger,
	Popover as RACPopover,
} from "react-aria-components";

export interface PopoverProps {
	/** One React Aria trigger (Button, IconButton). */
	trigger: ReactNode;
	children: ReactNode;
	"aria-label": string;
	placement?:
		| "bottom start"
		| "bottom end"
		| "top start"
		| "top end"
		| "bottom"
		| "top";
	"data-testid": string;
}

/** Small floating panel opened by a button (details, a short explanation). Esc and outside click close it. */
export function Popover({
	trigger,
	children,
	placement = "bottom start",
	...props
}: PopoverProps) {
	return (
		<DialogTrigger>
			{trigger}
			<RACPopover
				className="rounded-control border-line bg-paper text-body text-fg shadow-popover max-w-sm border p-4 outline-none"
				offset={6}
				placement={placement}
			>
				<Dialog
					aria-label={props["aria-label"]}
					className="outline-none"
					data-testid={props["data-testid"]}
				>
					{children}
				</Dialog>
			</RACPopover>
		</DialogTrigger>
	);
}
