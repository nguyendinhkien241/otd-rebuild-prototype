"use client";

import { ChevronRight } from "lucide-react";
import {
	Breadcrumb,
	Breadcrumbs as RACBreadcrumbs,
} from "react-aria-components";
import { Link } from "./link";

export interface Crumb {
	label: string;
	/** Leave out on the last crumb (the current page). */
	href?: string;
}

function slugOf(label: string): string {
	return label
		.toLowerCase()
		.replace(/[^a-z0-9]+/g, "-")
		.replace(/^-|-$/g, "");
}

/** Path back to the list ("Cases › 24117"). Links get `crumb-<label-slug>`. */
export function Breadcrumbs({ items }: { items: Crumb[] }) {
	return (
		<RACBreadcrumbs className="text-body flex min-w-0 items-center gap-1.5">
			{items.map((c, i) => (
				<Breadcrumb
					className="flex min-w-0 items-center gap-1.5"
					id={`${c.label}|${c.href ?? ""}`}
					key={`${c.label}|${c.href ?? ""}`}
				>
					{c.href ? (
						<Link data-testid={`crumb-${slugOf(c.label)}`} href={c.href}>
							{c.label}
						</Link>
					) : (
						<span aria-current="page" className="text-fg-muted truncate">
							{c.label}
						</span>
					)}
					{i < items.length - 1 ? (
						<ChevronRight
							aria-hidden="true"
							className="text-fg-faint size-3.5 shrink-0"
							strokeWidth={1.75}
						/>
					) : null}
				</Breadcrumb>
			))}
		</RACBreadcrumbs>
	);
}
