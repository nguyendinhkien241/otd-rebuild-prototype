"use client";

import {
	BookOpen,
	CalendarClock,
	Hash,
	LayoutDashboard,
	ListChecks,
	Scale,
	TriangleAlert,
	Users,
} from "lucide-react";
import {
	Checklist,
	ChecklistRow,
	ColumnChart,
	type ColumnDatum,
	CountChip,
	SectionNav,
	SegmentBar,
	StatStrip,
	StatTile,
	TodayCard,
	TodayLine,
} from "@/shared/ui";
import { KitSection, Specimen } from "./section";

const ICON = { strokeWidth: 1.75 } as const;
const KIT_DAYS: [string, string, number][] = [
	["Thu", "19", 0],
	["Fri", "20", 1],
	["Sat", "21", 2],
	["Sun", "22", 5],
	["Mon", "23", 2],
	["Tue", "24", 3],
	["Wed", "25", 2],
];
const KIT_COLUMNS: ColumnDatum[] = KIT_DAYS.map(([label, day, value], i) => ({
	id: `nov-${day}`,
	label,
	sublabel: day,
	value,
	emphasis: i === 0,
	description: `${label}, Nov ${day}: ${value} tickets`,
}));

/** v5 dashboard parts: count chips, stat tiles, the home card, the div charts, the checklist and the vertical
 *  section menu, each in its states. */
export function KitDashboardParts() {
	return (
		<KitSection
			id="kit-dashboard"
			note="Parts of the Today page and the Firm Setup overview. Levels: danger (overdue, blocking), warning (needs attention), brand (headline, no urgency), neutral (just a size). A zero always reads neutral."
			title="Dashboard parts"
		>
			<div className="flex flex-col gap-10">
				<Specimen label="CountChip: neutral, brand, open, warning, danger, zero, md with suffix">
					<div className="flex flex-wrap items-center gap-3">
						<CountChip count={12} />
						<CountChip count={11} tone="brand" />
						<CountChip count={4} tone="open" />
						<CountChip count={3} tone="warning" />
						<CountChip count={2} tone="danger" />
						<CountChip count={0} tone="danger" />
						<CountChip count={2} size="md" suffix="overdue" tone="danger" />
					</div>
				</Specimen>
				<Specimen label="StatStrip of StatTile lg: warning with emphasis, brand link, neutral link, warning at zero">
					<StatStrip aria-label="Kit figures" data-testid="pnl-kit-stats">
						<StatTile
							count={2}
							data-testid="pnl-kit-stats-attention"
							emphasis
							hint="Users, Number Sequences"
							icon={<TriangleAlert {...ICON} />}
							label="Needs attention"
							tone="warning"
							value={2}
						/>
						<StatTile
							count={11}
							data-testid="pnl-kit-stats-users"
							hint="No account locked"
							href="/_kit#kit-dashboard"
							icon={<Users {...ICON} />}
							label="Active users"
							tone="brand"
							value={11}
						/>
						<StatTile
							count={12}
							data-testid="pnl-kit-stats-payment-types"
							hint="7 receipts, 5 refunds"
							href="/_kit#kit-dashboard"
							icon={<BookOpen {...ICON} />}
							label="Payment types"
							value={12}
						/>
						<StatTile
							count={0}
							data-testid="pnl-kit-stats-zero"
							emphasis
							hint="Nothing waiting"
							icon={<ListChecks {...ICON} />}
							label="Overdue tasks"
							tone="danger"
							value={0}
						/>
					</StatStrip>
				</Specimen>
				<Specimen label="StatTile md and sm (sm with emphasis is tinted)">
					<div className="grid grid-cols-3 gap-4">
						<StatTile
							data-testid="pnl-kit-stat-md"
							hint="12 receipts"
							label="Deposited this month"
							size="md"
							tone="brand"
							value="$4,210.00"
						/>
						<StatTile
							count={5}
							data-testid="pnl-kit-stat-sm"
							emphasis
							hint="Not on a deposit yet"
							icon={<Hash {...ICON} />}
							label="Undeposited"
							size="sm"
							tone="warning"
							value="$1,356.00"
						/>
						<StatTile
							count={1}
							data-testid="pnl-kit-stat-sm-danger"
							emphasis
							hint="Cheque returned"
							icon={<Scale {...ICON} />}
							label="Returned"
							size="sm"
							tone="danger"
							value="$150.00"
						/>
					</div>
				</Specimen>
				<div className="grid grid-cols-2 gap-8">
					<Specimen label="SegmentBar">
						<SegmentBar
							aria-label="Open tasks by due date"
							data-testid="kit-segment-bar"
							segments={[
								{ id: "overdue", label: "Overdue", value: 2, tone: "danger" },
								{ id: "today", label: "Due today", value: 3, tone: "warning" },
								{ id: "later", label: "Later", value: 6, tone: "brand" },
								{ id: "none", label: "No due date", value: 1, tone: "neutral" },
							]}
						/>
					</Specimen>
					<Specimen label="ColumnChart (today emphasised, zero stub)">
						<ColumnChart
							aria-label="Tickets in court per day"
							data={KIT_COLUMNS}
							data-testid="kit-column-chart"
							height={112}
						/>
					</Specimen>
				</div>
				<Specimen label="TodayCard: danger with rule, warning with rule, brand, zero (neutral)">
					<div className="grid grid-cols-2 gap-4">
						<TodayCard
							aside={
								<CountChip count={1} size="md" suffix="overdue" tone="danger" />
							}
							caption="due today or earlier"
							count={4}
							data-testid="card-kit-parts-tasks"
							href="/_kit#kit-dashboard"
							icon={<ListChecks {...ICON} />}
							linkLabel="Open my tasks"
							title="My tasks"
							tone="danger"
						>
							<TodayLine aside="Overdue" asideTone="danger">
								Request disclosure, 24117
							</TodayLine>
							<TodayLine aside="Today">Call client, 24185</TodayLine>
						</TodayCard>
						<TodayCard
							caption="not sent yet"
							count={3}
							data-testid="card-kit-parts-unsent"
							href="/_kit#kit-dashboard"
							icon={<Hash {...ICON} />}
							linkLabel="Open unsent requests"
							title="Unsent requests"
							tone="warning"
						>
							<TodayLine aside="No PDF">Robinson · 24184</TodayLine>
							<TodayLine aside="2d old">Nguyen · 24111</TodayLine>
						</TodayCard>
						<TodayCard
							caption="tickets in court"
							count={37}
							data-testid="card-kit-parts-court"
							href="/_kit#kit-dashboard"
							icon={<CalendarClock {...ICON} />}
							linkLabel="Open watch list"
							title="Court dates"
							tone="brand"
						>
							<TodayLine aside="Nov 20, 2:00 PM">
								K3473501 · Newmarket
							</TodayLine>
						</TodayCard>
						<TodayCard
							caption="trust accounts behind"
							count={0}
							data-testid="card-kit-parts-zero"
							href="/_kit#kit-dashboard"
							icon={<Scale {...ICON} />}
							linkLabel="Open reconciliation"
							title="Months to reconcile"
							tone="warning"
						>
							<TodayLine>Every trust account is up to date.</TodayLine>
						</TodayCard>
					</div>
				</Specimen>
				<div className="grid grid-cols-[14rem_minmax(0,1fr)] gap-8">
					<Specimen label="SectionNav (current: Users)">
						<div className="rounded-surface border-line flex h-64 overflow-hidden border">
							<SectionNav
								aria-label="Kit sections"
								currentHref="/_kit#kit-users"
								data-testid="kit-section-nav"
								items={[
									{
										id: "overview",
										label: "Overview",
										href: "/_kit#kit-overview-x",
										icon: <LayoutDashboard {...ICON} />,
									},
									{
										id: "users",
										label: "Users",
										href: "/_kit#kit-users",
										icon: <Users {...ICON} />,
									},
									{
										id: "surcharge",
										label: "Surcharge",
										href: "/_kit#kit-surcharge",
										icon: <Scale {...ICON} />,
									},
									{
										id: "catalogs",
										label: "Catalogs",
										href: "/_kit#kit-catalogs",
										icon: <BookOpen {...ICON} />,
									},
								]}
								title="Firm Setup"
							/>
						</div>
					</Specimen>
					<Specimen label="Checklist with ChecklistRow: ok, needs attention">
						<Checklist
							data-testid="pnl-kit-checklist"
							summary="2 of 3 ok"
							title="Configuration checklist"
						>
							<ChecklistRow
								data-row="kit-section"
								data-section="users"
								data-testid="kit-checklist-link-users"
								href="/_kit#kit-dashboard"
								icon={<Users {...ICON} />}
								label="Users"
								state="ok"
								summary="11 active users, 1 inactive"
							/>
							<ChecklistRow
								data-row="kit-section"
								data-section="number-sequences"
								data-testid="kit-checklist-link-number-sequences"
								href="/_kit#kit-dashboard"
								icon={<Hash {...ICON} />}
								label="Number Sequences"
								note="1 sequence without a start number"
								state="attention"
								summary="Next receipt #5051, 6 sequences"
							/>
							<ChecklistRow
								data-row="kit-section"
								data-section="catalogs"
								data-testid="kit-checklist-link-catalogs"
								href="/_kit#kit-dashboard"
								icon={<BookOpen {...ICON} />}
								label="Catalogs"
								state="ok"
								summary="26 catalogs: Courts, Icons, Officers, Prosecutors and more"
							/>
						</Checklist>
					</Specimen>
				</div>
			</div>
		</KitSection>
	);
}
