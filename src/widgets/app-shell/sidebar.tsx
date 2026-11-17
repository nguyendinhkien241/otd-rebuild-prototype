"use client";

import { CalendarCheck } from "lucide-react";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { NAV, NAV_GROUPS, type NavItem } from "@/app/nav";
import type { Role } from "@/shared/lib/session";
import { NavLink } from "@/shared/ui";

/** The entry whose href is the longest prefix of the path ("/cases/watch-list" beats "/cases"). */
function currentId(pathname: string, items: NavItem[]): string | null {
	if (pathname === "/") return "home";
	let best: NavItem | null = null;
	for (const it of items) {
		const hit = pathname === it.href || pathname.startsWith(`${it.href}/`);
		if (hit && (!best || it.href.length > best.href.length)) best = it;
	}
	return best?.id ?? null;
}

/** Fixed sidebar (272px, rail): logo, "Today", then Work / Finance / Admin. Entries the role may not use are hidden. */
export function Sidebar({ role }: { role: Role }) {
	const pathname = usePathname() ?? "/";
	const visible = NAV.filter((it) => it.roles.includes(role));
	const active = currentId(pathname, visible);
	return (
		<aside className="w-sidebar border-line bg-rail flex shrink-0 flex-col border-r">
			<div className="h-header flex shrink-0 items-center px-5">
				<Image
					alt="OTD Ticket Defenders Legal Services"
					className="h-6 w-auto"
					height={338}
					priority
					src="/logo-dark-text.png"
					width={2725}
				/>
			</div>
			<nav
				aria-label="Main"
				className="min-h-0 flex-1 overflow-y-auto px-2.5 pt-3 pb-6"
			>
				<ul className="flex flex-col gap-px">
					<li>
						<NavLink
							data-testid="shell-nav-home"
							href="/"
							icon={<CalendarCheck strokeWidth={1.75} />}
							isCurrent={active === "home"}
						>
							Today
						</NavLink>
					</li>
				</ul>
				{NAV_GROUPS.map((g) => {
					const items = visible.filter((it) => it.group === g.id);
					if (items.length === 0) return null;
					const headingId = `shell-nav-group-${g.id}`;
					return (
						<div key={g.id}>
							<div
								className="text-caption text-fg-muted px-2.5 pt-5 pb-1.5 font-medium"
								id={headingId}
							>
								{g.label}
							</div>
							<ul aria-labelledby={headingId} className="flex flex-col gap-px">
								{items.map((it) => (
									<li key={it.id}>
										<NavLink
											data-testid={`shell-nav-${it.id}`}
											href={it.href}
											icon={<it.icon strokeWidth={1.75} />}
											isCurrent={active === it.id}
										>
											{it.label}
										</NavLink>
									</li>
								))}
							</ul>
						</div>
					);
				})}
			</nav>
		</aside>
	);
}
