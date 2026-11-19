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

/** Một khối của trang đầu. Mỗi module thêm khối của mình (widget ở src/widgets/<module>-today);
 *  `source` ghi REQ hoặc BR nguồn của hàng đợi, `roles` giới hạn vai thấy khối (bỏ trống = mọi vai).
 *  Thứ tự mảng là thứ bậc ưu tiên (v5, bố cục bento): việc gấp trước, nên hàng đầu là các khối gấp;
 *  `wide` cho khối có biểu đồ (8/12 cột), khối thường 4 cột. */
export interface TodayItem {
	id: string;
	source: string;
	roles?: string[];
	wide?: boolean;
	Widget: ComponentType;
}

export const TODAY: TodayItem[] = [
	{
		id: "tasks-my-tasks",
		source: "REQ-TSK-08, BR-TSK-05",
		Widget: TasksTodayMine,
	},
	{
		id: "trust-shortfalls",
		source: "REQ-TRU-12, BR-TRU-04, MSG_GLOBAL_W01",
		roles: ["ROLE-ADMIN"],
		Widget: TrustAccountingTodayShortfalls,
	},
	{
		id: "disclosure-overdue",
		source: "REQ-DISC-13, BR-DISC-17",
		Widget: OverdueDisclosureToday,
	},
	{
		id: "disclosure-unsent",
		source: "REQ-DISC-15, BR-DISC-28",
		Widget: UnsentRequestsToday,
	},
	{
		id: "cases-upcoming-court-dates",
		source: "REQ-CASE-16, BR-CASE-36",
		roles: ["ROLE-STAFF", "ROLE-ADMIN"],
		wide: true,
		Widget: CasesTodayUpcoming,
	},
	{
		id: "months-to-reconcile",
		source: "REQ-BNK-01, BR-BNK-04, BR-BNK-05, BR-BNK-19",
		roles: ["ROLE-ADMIN"],
		Widget: MonthsToReconcileToday,
	},
	{
		id: "disclosure-ready",
		source: "REQ-DISC-14, BR-DISC-27",
		Widget: ReadyForPickupToday,
	},
];
