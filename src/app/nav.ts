import {
	ArrowLeftRight,
	Banknote,
	Briefcase,
	Building2,
	CalendarClock,
	FileSearch,
	Landmark,
	ListChecks,
	type LucideIcon,
	Receipt,
	Share2,
	Users,
	Vault,
	Wallet,
} from "lucide-react";
import type { Role } from "@/shared/lib/session";

export type NavGroupId = "work" | "finance" | "admin";

/** Sidebar groups in display order (`specs/overview.md` §Kiến trúc thông tin). "Today" (`/`) sits above them. */
export const NAV_GROUPS: {
	id: NavGroupId;
	label: "Work" | "Finance" | "Admin";
}[] = [
	{ id: "work", label: "Work" },
	{ id: "finance", label: "Finance" },
	{ id: "admin", label: "Admin" },
];

export interface NavItem {
	/** Test id `shell-nav-<id>`. */
	id: string;
	label: string;
	href: string;
	group: NavGroupId;
	/** Roles that see the entry; any other role does not see it at all (rbac: hide, never grey out). */
	roles: Role[];
	icon: LucideIcon;
}

const ALL: Role[] = ["ROLE-ADMIN", "ROLE-STAFF"];
const ADMIN: Role[] = ["ROLE-ADMIN"];

/** Routes shown without the shell (no sidebar, no header): the sign-in page (SCR-FIRM-01). */
export const BARE_ROUTES = ["/login"];

/** Sidebar entries in group order. Labels and roles from `specs/overview.md` §Nhóm menu; routes as in the earlier
 *  prototype. A module edits only its own entry here; the app shell reads this list. */
export const NAV: NavItem[] = [
	{
		id: "clients",
		label: "Clients",
		href: "/clients",
		group: "work",
		roles: ALL,
		icon: Users,
	},
	{
		id: "cases",
		label: "Cases",
		href: "/cases",
		group: "work",
		roles: ALL,
		icon: Briefcase,
	},
	{
		id: "cases-watch-list",
		label: "Watch List",
		href: "/cases/watch-list",
		group: "work",
		roles: ALL,
		icon: CalendarClock,
	},
	{
		id: "tasks",
		label: "Tasks",
		href: "/tasks",
		group: "work",
		roles: ALL,
		icon: ListChecks,
	},
	{
		id: "disclosure",
		label: "Disclosure",
		href: "/disclosure",
		group: "work",
		roles: ALL,
		icon: FileSearch,
	},
	{
		id: "subcontracting",
		label: "Subcontracting",
		href: "/subcontracting",
		group: "work",
		roles: ALL,
		icon: Share2,
	},
	{
		id: "billing",
		label: "Billing",
		href: "/billing",
		group: "finance",
		roles: ALL,
		icon: Receipt,
	},
	{
		id: "payments",
		label: "Payments",
		href: "/payments",
		group: "finance",
		roles: ALL,
		icon: Wallet,
	},
	{
		id: "payments-deposits",
		label: "Deposits",
		href: "/payments/deposits",
		group: "finance",
		roles: ADMIN,
		icon: Banknote,
	},
	{
		id: "trust-accounting",
		label: "Trust Accounting",
		href: "/trust-accounting",
		group: "finance",
		roles: ADMIN,
		icon: Landmark,
	},
	{
		id: "trust-accounting-deposits",
		label: "Trust Deposits",
		href: "/trust-accounting/deposits",
		group: "finance",
		roles: ADMIN,
		icon: Vault,
	},
	{
		id: "bank-reconciliation",
		label: "Monthly Account Reconciliation",
		href: "/bank-reconciliation",
		group: "finance",
		roles: ADMIN,
		icon: ArrowLeftRight,
	},
	{
		id: "firm-setup",
		label: "Firm Setup",
		href: "/firm-setup",
		group: "admin",
		// both roles (controller ruling R18): rbac lets ROLE-STAFF maintain business catalogs, surcharge table
		// and court notes; the admin-only pages inside Firm Setup are hidden by the module itself
		roles: ALL,
		icon: Building2,
	},
];
