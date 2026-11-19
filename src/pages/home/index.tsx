"use client";

import {
	AlarmClock,
	ArrowLeftRight,
	CalendarClock,
	FileWarning,
	Landmark,
	PackageCheck,
} from "lucide-react";
import type { ReactNode } from "react";
import { useOverdueRows, useReadyRows } from "@/features/disclosure-flow";
import { formatMoney } from "@/shared/lib/format";
import { formatMonth } from "@/shared/lib/reconcile";
import { useSession } from "@/shared/lib/session";
import {
	EmptyState,
	PageBody,
	PageHeader,
	StatStrip,
	StatTile,
	type StatTone,
	TodayQuiet,
} from "@/shared/ui";
import {
	monthsToReconcileHref,
	useMonthsToReconcile,
} from "@/widgets/bank-reconciliation-today";
import { useCourtDateWindows } from "@/widgets/cases-today";
import { taskRemindersHref, useMyReminders } from "@/widgets/tasks-today";
import {
	TRUST_SHORTFALLS_HREF,
	useTrustShortfalls,
} from "@/widgets/trust-accounting-today";
import { TODAY, type TodayItem } from "./today";

interface Kpi {
	id: string;
	label: string;
	count: number;
	value?: ReactNode;
	tone: StatTone;
	icon: ReactNode;
	hint: ReactNode;
	href: string;
}

const ICON = { strokeWidth: 1.75 } as const;

/** The four headline figures of the dashboard: two for every role, two by role. Every figure is the count of a
 *  queue that already has a block below (same hook, same source). */
function useKpis(isAdmin: boolean): Kpi[] {
	const reminders = useMyReminders();
	const court = useCourtDateWindows();
	const shortfalls = useTrustShortfalls();
	const months = useMonthsToReconcile();
	const overdueDisclosure = useOverdueRows();
	const ready = useReadyRows();
	const overdueTasks = reminders.filter((r) => r.overdue).length;
	const shortfallTotal = shortfalls.reduce((s, r) => s + r.book, 0);

	const common: Kpi[] = [
		{
			id: "overdue-tasks",
			label: "My overdue tasks",
			count: overdueTasks,
			tone: "danger",
			icon: <AlarmClock {...ICON} />,
			hint: `of ${reminders.length} due today or earlier`,
			href: taskRemindersHref,
		},
		{
			id: "court-week",
			label: "Court dates, next 7 days",
			count: court.week.length,
			tone: "brand",
			icon: <CalendarClock {...ICON} />,
			hint: `${court.month.length} within a month`,
			href: "/cases/watch-list",
		},
	];
	if (isAdmin) {
		return [
			...common,
			{
				id: "trust-shortfalls",
				label: "Trust shortfalls",
				count: shortfalls.length,
				tone: "danger",
				icon: <Landmark {...ICON} />,
				hint:
					shortfalls.length > 0
						? `${formatMoney(shortfallTotal)} book balance in total`
						: "No ticket below zero",
				href: TRUST_SHORTFALLS_HREF,
			},
			{
				id: "months-to-reconcile",
				label: "Months to reconcile",
				count: months.length,
				tone: "warning",
				icon: <ArrowLeftRight {...ICON} />,
				hint:
					months[0]
						? `Oldest open month: ${formatMonth(months[0].month)}`
						: "Every trust account is up to date",
				href: monthsToReconcileHref(months),
			},
		];
	}
	return [
		...common,
		{
			id: "overdue-disclosure",
			label: "Overdue disclosure",
			count: overdueDisclosure.length,
			tone: "danger",
			icon: <FileWarning {...ICON} />,
			hint: "Tickets and additional items overdue",
			href: "/disclosure/overdue",
		},
		{
			id: "ready-for-pickup",
			label: "Ready for pickup",
			count: ready.length,
			tone: "brand",
			icon: <PackageCheck {...ICON} />,
			hint: "Tickets with disclosure to pick up",
			href: "/disclosure/ready",
		},
	];
}

const longDate = () =>
	new Date().toLocaleDateString("en-US", {
		weekday: "long",
		month: "long",
		day: "numeric",
		year: "numeric",
	});

function ZoneHeading({ children }: { children: ReactNode }) {
	return (
		<h2 className="text-caption text-fg-muted mb-3 font-semibold tracking-wide uppercase">
			{children}
		</h2>
	);
}

/** Home dashboard by role (DESIGN.md §5 "Trang đầu", v5 layout): headline figures on top, then "Needs attention"
 *  (wide, left) beside "This week" (narrow, right), and the lighter queues under the attention blocks. */
export default function HomePage() {
	const session = useSession();
	const role = session?.role;
	const blocks = TODAY.filter(
		(t) => !t.roles || (role !== undefined && t.roles.includes(role)),
	);
	const kpis = useKpis(role === "ROLE-ADMIN");
	const zone = (z: TodayItem["zone"]) => blocks.filter((b) => b.zone === z);
	const attention = zone("attention");
	const week = zone("week");
	const later = zone("later");
	const firstName = session?.name.split(" ")[0];

	return (
		<PageBody data-testid="page-home">
			<PageHeader
				meta={firstName ? `${longDate()} · Signed in as ${firstName}` : longDate()}
				title="Today"
			/>
			{blocks.length === 0 ? (
				<EmptyState
					data-testid="home-empty"
					title="Nothing needs your attention today."
				/>
			) : (
				<div className="flex flex-col gap-8">
					<StatStrip aria-label="At a glance" data-testid="pnl-today-kpis">
						{kpis.map((k) => (
							<StatTile
								count={k.count}
								data-testid={`pnl-today-kpis-${k.id}`}
								emphasis
								hint={k.hint}
								href={k.href}
								icon={k.icon}
								key={k.id}
								label={k.label}
								tone={k.tone}
								value={k.value ?? k.count}
							/>
						))}
					</StatStrip>
					<div className="grid grid-cols-[minmax(0,1fr)_22.5rem] items-start gap-6">
						<div className="flex min-w-0 flex-col gap-8">
							{attention.length > 0 ? (
								<section
									aria-labelledby="home-zone-attention"
									data-testid="pnl-today-attention"
								>
									<ZoneHeading>
										<span id="home-zone-attention">Needs attention</span>
									</ZoneHeading>
									<div className="grid grid-cols-2 gap-4">
										{attention.map(({ id, Widget }) => (
											<Widget key={id} />
										))}
									</div>
								</section>
							) : null}
							{later.length > 0 ? (
								<section
									aria-labelledby="home-zone-later"
									data-testid="pnl-today-later"
								>
									<ZoneHeading>
										<span id="home-zone-later">Also waiting</span>
									</ZoneHeading>
									<TodayQuiet>
										<div className="grid grid-cols-2 gap-4">
											{later.map(({ id, Widget }) => (
												<Widget key={id} />
											))}
										</div>
									</TodayQuiet>
								</section>
							) : null}
						</div>
						{week.length > 0 ? (
							<section
								aria-labelledby="home-zone-week"
								className="flex flex-col"
								data-testid="pnl-today-week"
							>
								<ZoneHeading>
									<span id="home-zone-week">This week</span>
								</ZoneHeading>
								<div className="flex flex-col gap-4">
									{week.map(({ id, Widget }) => (
										<Widget key={id} />
									))}
								</div>
							</section>
						) : null}
					</div>
				</div>
			)}
		</PageBody>
	);
}
