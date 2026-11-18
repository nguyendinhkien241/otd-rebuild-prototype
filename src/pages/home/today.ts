import type { ComponentType } from "react";
import { CasesTodayUpcoming } from "@/widgets/cases-today";

/** Một khối của trang đầu. Mỗi module thêm khối của mình (widget ở src/widgets/<module>-today);
 *  `source` ghi REQ hoặc BR nguồn của hàng đợi, `roles` giới hạn vai thấy khối (bỏ trống = mọi vai). */
export interface TodayItem {
	id: string;
	source: string;
	roles?: string[];
	Widget: ComponentType;
}

export const TODAY: TodayItem[] = [
	{
		id: "cases-upcoming-court-dates",
		source: "REQ-CASE-16, BR-CASE-36",
		roles: ["ROLE-STAFF", "ROLE-ADMIN"],
		Widget: CasesTodayUpcoming,
	},
];
