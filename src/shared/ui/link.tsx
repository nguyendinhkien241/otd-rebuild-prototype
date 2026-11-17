"use client";

import type { ReactNode } from "react";
import {
	Link as RACLink,
	type LinkProps as RACLinkProps,
} from "react-aria-components";
import { cn } from "@/shared/lib/cn";

export type LinkTone = "accent" | "plain";

export interface LinkProps
	extends Omit<RACLinkProps, "className" | "children" | "style"> {
	/** "accent": cobalt text link (default). "plain": ink text that underlines on hover. */
	tone?: LinkTone;
	className?: string;
	children?: ReactNode;
	forceState?: "hover" | "focus";
	"data-testid": string;
}

const tones: Record<LinkTone, string> = {
	accent:
		"text-accent decoration-1 underline-offset-4 is-hover:text-accent-hover is-hover:underline",
	plain:
		"text-fg decoration-1 decoration-line-hover underline-offset-4 is-hover:underline",
};

/** Navigation link (client-side through RouterProvider). For identifiers wrap the text in <Mono>. */
export function Link({
	tone = "accent",
	className,
	children,
	forceState,
	...props
}: LinkProps) {
	return (
		<RACLink
			{...props}
			className={cn(
				"rounded-badge is-focus:outline-2 is-focus:outline-accent is-focus:outline-offset-2 cursor-pointer outline-none",
				tones[tone],
				className,
			)}
			data-force={forceState}
		>
			{children}
		</RACLink>
	);
}
