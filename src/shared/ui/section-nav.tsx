"use client";

import type { ReactNode } from "react";
import { NavLink } from "./nav-link";

export interface SectionNavItem {
	id: string;
	label: string;
	href: string;
	/** A lucide icon element. */
	icon: ReactNode;
}

export interface SectionNavProps {
	/** Caption above the items, styled like a sidebar group label (e.g. "Firm Setup"). */
	title?: string;
	items: SectionNavItem[];
	/** href of the item to mark current. */
	currentHref?: string;
	"aria-label": string;
	/** The <nav>; each item gets `<testid>-<id>`. */
	"data-testid": string;
}

/** Vertical section menu inside the content area of a module with many pages (v5, Firm Setup): a 224px rail
 *  column with a hairline on the right, items are sidebar NavLinks (current item: light green fill, deep green
 *  label and icon, logo-green rule). */
export function SectionNav({
	title,
	items,
	currentHref,
	...rest
}: SectionNavProps) {
	const testId = rest["data-testid"];
	return (
		<nav
			aria-label={rest["aria-label"]}
			className="border-line bg-rail flex w-56 shrink-0 flex-col overflow-y-auto border-r px-3 pt-6 pb-6"
			data-testid={testId}
		>
			{title ? (
				<p className="text-caption text-fg-muted px-2.5 pb-1.5 font-medium">
					{title}
				</p>
			) : null}
			<ul className="flex flex-col gap-0.5">
				{items.map((it) => (
					<li key={it.id}>
						<NavLink
							data-testid={`${testId}-${it.id}`}
							href={it.href}
							icon={it.icon}
							isCurrent={it.href === currentHref}
						>
							{it.label}
						</NavLink>
					</li>
				))}
			</ul>
		</nav>
	);
}
