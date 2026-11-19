"use client";

import {
	BookOpen,
	Building,
	CreditCard,
	Hash,
	Landmark,
	LayoutDashboard,
	type LucideIcon,
	Percent,
	Scale,
	SlidersHorizontal,
	Users,
} from "lucide-react";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { useSession } from "@/shared/lib/session";
import { SectionNav } from "@/shared/ui";

export interface SetupSection {
	id: string;
	label: string;
	href: string;
	adminOnly: boolean;
	icon: LucideIcon;
}

/** Overview first, then the nine sections of Firm Setup. ROLE-STAFF may use Surcharge and Catalogs only (rbac,
 *  ruling R18); the Overview is ROLE-ADMIN only. */
export const SETUP_SECTIONS: SetupSection[] = [
	{
		id: "overview",
		label: "Overview",
		href: "/firm-setup",
		adminOnly: true,
		icon: LayoutDashboard,
	},
	{
		id: "users",
		label: "Users",
		href: "/firm-setup/users",
		adminOnly: true,
		icon: Users,
	},
	{
		id: "settings",
		label: "Settings",
		href: "/firm-setup/settings",
		adminOnly: true,
		icon: SlidersHorizontal,
	},
	{
		id: "offices",
		label: "Offices",
		href: "/firm-setup/offices",
		adminOnly: true,
		icon: Building,
	},
	{
		id: "tax-rates",
		label: "Tax Rates",
		href: "/firm-setup/tax-rates",
		adminOnly: true,
		icon: Percent,
	},
	{
		id: "bank-accounts",
		label: "Bank Accounts",
		href: "/firm-setup/bank-accounts",
		adminOnly: true,
		icon: Landmark,
	},
	{
		id: "payment-types",
		label: "Payment Types",
		href: "/firm-setup/payment-types",
		adminOnly: true,
		icon: CreditCard,
	},
	{
		id: "number-sequences",
		label: "Number Sequences",
		href: "/firm-setup/number-sequences",
		adminOnly: true,
		icon: Hash,
	},
	{
		id: "surcharge",
		label: "Surcharge",
		href: "/firm-setup/surcharge",
		adminOnly: false,
		icon: Scale,
	},
	{
		id: "catalogs",
		label: "Catalogs",
		href: "/firm-setup/catalogs",
		adminOnly: false,
		icon: BookOpen,
	},
];

/** Vertical section menu of Firm Setup (v5, layout of direction B): left of the content on every Firm Setup page,
 *  replacing the row of section links. Shows only the sections the role may open. */
export function SetupNav() {
	const pathname = usePathname() ?? "";
	const role = useSession()?.role;
	const isAdmin = role === "ROLE-ADMIN";
	return (
		<SectionNav
			aria-label="Firm setup sections"
			currentHref={pathname}
			data-testid="firm-setup-nav"
			items={SETUP_SECTIONS.filter((s) => isAdmin || !s.adminOnly).map((s) => ({
				id: s.id,
				label: s.label,
				href: s.href,
				icon: <s.icon strokeWidth={1.75} />,
			}))}
			title="Firm Setup"
		/>
	);
}

/** Layout of every Firm Setup route (app/firm-setup/layout.tsx): the section menu on the left, the page on the
 *  right in its own scroll area, so list pages still fill the height. */
export function SetupLayout({ children }: { children: ReactNode }) {
	return (
		<div className="flex h-full min-h-0">
			<SetupNav />
			<div className="relative min-h-0 min-w-0 flex-1 overflow-y-auto">
				{children}
			</div>
		</div>
	);
}
