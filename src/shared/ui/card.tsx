"use client";

import { createContext, type ReactNode, useContext } from "react";
import { cn } from "@/shared/lib/cn";

/** Set inside a Card. `flush`: the card has no padding, so a DataTable or TabList inside insets its own
 *  content (24px) and drops the outer lines that would double the card border. */
export const CardContext = createContext<{ flush: boolean } | null>(null);

export function useCard() {
	return useContext(CardContext);
}

export interface CardProps {
	children: ReactNode;
	/** "md" (default): 20px top/bottom, 24px sides. "none": content touches the border (tables, tab blocks). */
	padding?: "none" | "md";
	/** Gives the card a name; it then renders as a <section>. */
	"aria-label"?: string;
	className?: string;
	"data-testid"?: string;
}

/** 1px bordered surface of the entity overview (DESIGN.md §5, ◆B 2026-11-18): paper, `line` border,
 *  6px corners, no shadow. A Card inside a Card renders as a plain block (no card in a card). */
export function Card({
	children,
	padding = "md",
	className,
	...rest
}: CardProps) {
	const parent = useContext(CardContext);
	// flush cards clip row hover fills to the rounded corners (menus and popovers are portaled, not clipped)
	const pad = padding === "md" ? "px-6 py-5" : "overflow-hidden";
	const Tag = rest["aria-label"] ? "section" : "div";
	if (parent) {
		// already inside a card: keep the content, never draw a second frame
		return (
			<Tag
				aria-label={rest["aria-label"]}
				className={cn(pad, className)}
				data-testid={rest["data-testid"]}
			>
				{children}
			</Tag>
		);
	}
	return (
		<CardContext.Provider value={{ flush: padding === "none" }}>
			<Tag
				aria-label={rest["aria-label"]}
				className={cn(
					"rounded-surface border-line bg-paper min-w-0 border",
					pad,
					className,
				)}
				data-testid={rest["data-testid"]}
			>
				{children}
			</Tag>
		</CardContext.Provider>
	);
}
