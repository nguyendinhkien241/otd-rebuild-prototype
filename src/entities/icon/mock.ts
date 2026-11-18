import type { Icon } from "./model/types";

const row = (
	n: number,
	ICON: string,
	active = true,
	deleted = false,
): Icon => ({
	id: `icn-${String(n).padStart(4, "0")}`,
	ICON,
	ynIsActive: active,
	ynDeleted: deleted,
});

export const mockIcons: Icon[] = [
	row(1, "TOR"),
	row(2, "SCB"),
	row(3, "NYK"),
	row(4, "MIS"),
	row(5, "NWM"),
	row(6, "OSH"),
	row(7, "BRM"),
	row(8, "HAM"),
	row(9, "ETB", false),
	row(10, "XXX", false, true),
];
