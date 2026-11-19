"use client";

import type { ReactNode } from "react";
import { Link as RACLink } from "react-aria-components";
import { cn } from "@/shared/lib/cn";

export interface NavLinkProps {
	href: string;
	icon: ReactNode;
	children: ReactNode;
	isCurrent?: boolean;
	forceState?: "hover" | "focus";
	"data-testid": string;
}

/** Sidebar entry: 32px row, 14px label. Current page: very light green fill, deep green label and icon,
 *  and a 2px logo-green rule on the left edge (v5). */
export function NavLink({
	href,
	icon,
	children,
	isCurrent,
	forceState,
	...rest
}: NavLinkProps) {
	return (
		<RACLink
			aria-current={isCurrent ? "page" : undefined}
			className={cn(
				"h-menu-item rounded-control text-body text-fg-2 relative flex items-center gap-2.5 px-2.5 transition-colors outline-none",
				"is-hover:bg-hover is-hover:text-fg",
				"is-focus:outline-2 is-focus:outline-accent is-focus:-outline-offset-2",
				isCurrent &&
					"bg-primary-bg text-primary-fg is-hover:bg-primary-bg is-hover:text-primary-fg before:bg-brand font-medium before:absolute before:inset-y-1.5 before:left-0 before:w-0.5 before:rounded-full",
			)}
			data-force={forceState}
			data-testid={rest["data-testid"]}
			href={href}
		>
			<span
				aria-hidden="true"
				className={cn(
					"flex size-4 shrink-0 items-center justify-center [&_svg]:size-4",
					isCurrent ? "text-primary-fg" : "text-fg-muted",
				)}
			>
				{icon}
			</span>
			<span className="truncate">{children}</span>
		</RACLink>
	);
}
