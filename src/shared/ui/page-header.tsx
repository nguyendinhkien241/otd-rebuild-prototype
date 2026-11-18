"use client";

import { Ellipsis } from "lucide-react";
import { type ReactNode, useEffect, useRef, useState } from "react";
import { cn } from "@/shared/lib/cn";
import { Breadcrumbs, type Crumb } from "./breadcrumbs";
import { IconButton } from "./icon-button";
import { Menu, MenuItem, MenuTrigger } from "./menu";

export type { Crumb };

export interface PageHeaderMoreItem {
	id: string;
	label: string;
	onAction?: () => void;
	href?: string;
	isDisabled?: boolean;
	disabledReason?: string;
	danger?: boolean;
	"data-testid": string;
}

export interface PageHeaderProps {
	/** Page title. Identifiers inside it use <Mono>. */
	title: ReactNode;
	/** Short line under the title (e.g. office, opened date). */
	meta?: ReactNode;
	description?: ReactNode;
	/** Shown ABOVE the title; the line is reserved on every page so titles sit at the same height. */
	breadcrumbs?: Crumb[];
	/** Badge next to the title. */
	status?: ReactNode;
	/** Exactly one Button with variant "primary", far right. Leave out in edit mode (Save is the primary). */
	primary?: ReactNode;
	/** At most 2 (secondary or ghost); extras are dropped. */
	secondary?: ReactNode[];
	/** Everything else, in the ⋯ menu. */
	more?: PageHeaderMoreItem[];
	/** Test id of the ⋯ button (default "header-btn-more"); its list is `<id>-list`. */
	moreTestId?: string;
	/** Extra content under the title row. */
	children?: ReactNode;
	className?: string;
}

/** Same title size, margins and action placement on every page: [⋯] [secondary ×2] [primary]. */
export function PageHeader({
	title,
	meta,
	description,
	breadcrumbs,
	status,
	primary,
	secondary,
	more,
	moreTestId = "header-btn-more",
	children,
	className,
}: PageHeaderProps) {
	// Browser tab and history show the page: "<title> · OTD" (title may hold <Mono>, so read its text).
	// Rendered as a React <title> (hoisted to <head>), so Next's streamed metadata title does not overwrite it.
	const titleRef = useRef<HTMLHeadingElement>(null);
	const [docTitle, setDocTitle] = useState("");
	useEffect(() => {
		// Join the title's parts with spaces (e.g. <Mono>24117</Mono> + name sit side by side without one).
		const parts = Array.from(titleRef.current?.childNodes ?? []).map((n) =>
			(n.textContent ?? "").trim(),
		);
		const text = parts.filter(Boolean).join(" ");
		setDocTitle((prev) => (prev === text ? prev : text));
	});
	const shownSecondary = (secondary ?? []).slice(0, 2);
	const hasActions =
		Boolean(primary) || shownSecondary.length > 0 || (more?.length ?? 0) > 0;
	return (
		<header className={cn("pt-6 pb-6", className)}>
			{docTitle ? <title>{`${docTitle} · OTD`}</title> : null}
			<div className="flex h-5 items-center">
				{breadcrumbs?.length ? <Breadcrumbs items={breadcrumbs} /> : null}
			</div>
			<div className="min-h-control mt-2 flex items-center justify-between gap-6">
				<div className="flex min-w-0 items-center gap-3">
					<h1
						className="text-fg text-title truncate font-semibold"
						ref={titleRef}
					>
						{title}
					</h1>
					{status ? (
						<div className="flex shrink-0 items-center">{status}</div>
					) : null}
				</div>
				{hasActions ? (
					<div className="flex shrink-0 items-center gap-2">
						{more?.length ? (
							<MenuTrigger>
								<IconButton
									data-testid={moreTestId}
									icon={<Ellipsis />}
									label="More actions"
								/>
								<Menu
									aria-label="More actions"
									data-testid={`${moreTestId}-list`}
									disabledKeys={more
										.filter((m) => m.isDisabled)
										.map((m) => m.id)}
									onAction={(key) =>
										more.find((m) => m.id === key)?.onAction?.()
									}
								>
									{more.map((m) => (
										<MenuItem
											danger={m.danger}
											data-testid={m["data-testid"]}
											disabledReason={m.disabledReason}
											href={m.href}
											id={m.id}
											isDisabled={m.isDisabled}
											key={m.id}
										>
											{m.label}
										</MenuItem>
									))}
								</Menu>
							</MenuTrigger>
						) : null}
						{shownSecondary.map((node, i) => (
							// biome-ignore lint/suspicious/noArrayIndexKey: at most two fixed slots
							<span className="contents" key={i}>
								{node}
							</span>
						))}
						{primary}
					</div>
				) : null}
			</div>
			{meta ? <div className="text-body text-fg-muted mt-1">{meta}</div> : null}
			{description ? (
				<p className="text-body text-fg-2 mt-2 max-w-3xl">{description}</p>
			) : null}
			{children ? <div className="mt-4">{children}</div> : null}
		</header>
	);
}
