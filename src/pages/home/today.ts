import type { ComponentType } from "react";
import { MonthsToReconcileToday } from "@/widgets/bank-reconciliation-today";
import { CasesTodayUpcoming } from "@/widgets/cases-today";
import {
	OverdueDisclosureToday,
	ReadyForPickupToday,
	UnsentRequestsToday,
} from "@/widgets/disclosure-today";
import { TasksTodayMine } from "@/widgets/tasks-today";
import { TrustAccountingTodayShortfalls } from "@/widgets/trust-accounting-today";

/** Where a block sits on the home dashboard (v5):
 *  "attention": overdue or blocking queues, the wide left column under "Needs attention", in this order;
 *  "week": the narrow right column "This week";
 *  "later": queues to work when the urgent ones are done, lighter, under the attention blocks. */
export type TodayZone = "attention" | "week" | "later";

/** Một khối của trang đầu. Mỗi module thêm khối của mình (widget ở src/widgets/<module>-today);
 *  `source` ghi REQ hoặc BR nguồn của hàng đợi, `roles` giới hạn vai thấy khối (bỏ trống = mọi vai). */
export interface TodayItem {
	id: string;
	source: string;
	roles?: string[];
	zone: TodayZone;
	Widget: ComponentType;
}

export const TODAY: TodayItem[] = [
	{
		id: "tasks-my-tasks",
		source: "REQ-TSK-08, BR-TSK-05",
		zone: "attention",
		Widget: TasksTodayMine,
	},
	{
		id: "disclosure-overdue",
		source: "REQ-DISC-13, BR-DISC-17",
		zone: "attention",
		Widget: OverdueDisclosureToday,
	},
	{
		id: "trust-shortfalls",
		source: "REQ-TRU-12, BR-TRU-04, MSG_GLOBAL_W01",
		roles: ["ROLE-ADMIN"],
		zone: "attention",
		Widget: TrustAccountingTodayShortfalls,
	},
	{
		id: "months-to-reconcile",
		source: "REQ-BNK-01, BR-BNK-04, BR-BNK-05, BR-BNK-19",
		roles: ["ROLE-ADMIN"],
		zone: "attention",
		Widget: MonthsToReconcileToday,
	},
	{
		id: "cases-upcoming-court-dates",
		source: "REQ-CASE-16, BR-CASE-36",
		roles: ["ROLE-STAFF", "ROLE-ADMIN"],
		zone: "week",
		Widget: CasesTodayUpcoming,
	},
	{
		id: "disclosure-ready",
		source: "REQ-DISC-14, BR-DISC-27",
		zone: "later",
		Widget: ReadyForPickupToday,
	},
	{
		id: "disclosure-unsent",
		source: "REQ-DISC-15, BR-DISC-28",
		zone: "later",
		Widget: UnsentRequestsToday,
	},
];
