"use client";

import { usePathname } from "next/navigation";
import { cn } from "@/shared/lib/cn";
import { useSession } from "@/shared/lib/session";
import { Link } from "@/shared/ui";

interface SetupSection {
	id: string;
	label: string;
	href: string;
	adminOnly: boolean;
}

const SECTIONS: SetupSection[] = [
	{ id: "overview", label: "Overview", href: "/firm-setup", adminOnly: false },
	{ id: "users", label: "Users", href: "/firm-setup/users", adminOnly: true },
	{
		id: "settings",
		label: "Settings",
		href: "/firm-setup/settings",
		adminOnly: true,
	},
	{
		id: "offices",
		label: "Offices",
		href: "/firm-setup/offices",
		adminOnly: true,
	},
	{
		id: "tax-rates",
		label: "Tax Rates",
		href: "/firm-setup/tax-rates",
		adminOnly: true,
	},
	{
		id: "bank-accounts",
		label: "Bank Accounts",
		href: "/firm-setup/bank-accounts",
		adminOnly: true,
	},
	{
		id: "payment-types",
		label: "Payment Types",
		href: "/firm-setup/payment-types",
		adminOnly: true,
	},
	{
		id: "number-sequences",
		label: "Number Sequences",
		href: "/firm-setup/number-sequences",
		adminOnly: true,
	},
	{
		id: "surcharge",
		label: "Surcharge",
		href: "/firm-setup/surcharge",
		adminOnly: false,
	},
	{
		id: "catalogs",
		label: "Catalogs",
		href: "/firm-setup/catalogs",
		adminOnly: false,
	},
];

/** Row of section links under the PageHeader of every Firm Setup page (the menu has one entry only).
 *  The current section is underlined like a tab; ROLE-STAFF sees Surcharge and Catalogs. */
export function SetupNav() {
	const pathname = usePathname() ?? "";
	const isAdmin = useSession()?.role === "ROLE-ADMIN";
	return (
		<nav
			aria-label="Firm setup sections"
			className="border-line mb-4 flex shrink-0 flex-wrap gap-x-6 border-b"
			data-testid="firm-setup-nav"
		>
			{SECTIONS.filter((s) => isAdmin || !s.adminOnly).map((s) => {
				const current = pathname === s.href;
				return (
					<Link
						aria-current={current ? "page" : undefined}
						className={cn(
							"text-body -mb-px border-b-2 py-2.5 no-underline",
							current
								? "border-primary text-fg font-medium"
								: "text-fg-muted is-hover:text-fg border-transparent",
						)}
						data-testid={`firm-setup-nav-${s.id}`}
						href={s.href}
						key={s.id}
						tone="plain"
					>
						{s.label}
					</Link>
				);
			})}
		</nav>
	);
}
