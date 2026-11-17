"use client";

import type { ReactNode } from "react";
import { Tooltip as RACTooltip, TooltipTrigger } from "react-aria-components";

export interface TooltipProps {
	/** Tooltip text. */
	content: ReactNode;
	/** One focusable React Aria element (Button, IconButton, Link). Tooltips do not open on disabled elements. */
	children: ReactNode;
	placement?: "top" | "bottom" | "left" | "right";
	delay?: number;
}

/** Short hint on hover or keyboard focus (dark surface, popover shadow). */
export function Tooltip({
	content,
	children,
	placement = "top",
	delay = 500,
}: TooltipProps) {
	return (
		<TooltipTrigger closeDelay={0} delay={delay}>
			{children}
			<RACTooltip
				className="rounded-badge bg-ink text-caption text-on-ink shadow-popover max-w-xs px-2 py-1 outline-none"
				offset={6}
				placement={placement}
			>
				{content}
			</RACTooltip>
		</TooltipTrigger>
	);
}
