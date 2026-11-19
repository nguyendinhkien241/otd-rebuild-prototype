"use client";

import { useId } from "react";
import {
	Tab as RACTab,
	TabList as RACTabList,
	Tabs as RACTabs,
} from "react-aria-components";
import type { CountTone } from "./count-chip";
import { TabCount, tabClass } from "./tabs";

export interface StatusTab {
	id: string;
	/** The filter value, e.g. "All", "Open"; this is the tab's whole accessible name. */
	label: string;
	count: number;
	/** Level of the count: "warning" for a queue to work, "danger" for a problem, "open" for done (default neutral). */
	tone?: CountTone;
}

export interface StatusTabsProps {
	items: StatusTab[];
	selectedKey: string;
	onSelectionChange: (id: string) => void;
	/** Word for word the SCR label of the filter row. */
	"aria-label": string;
	/** On the tab list; each tab gets `<testid>-<id>`. */
	"data-testid": string;
}

/** Status filter of a list page with counts. Goes in DataTable `toolbarStart`, left of the search. */
export function StatusTabs({
	items,
	selectedKey,
	onSelectionChange,
	...rest
}: StatusTabsProps) {
	const base = useId();
	const testId = rest["data-testid"];
	return (
		<RACTabs
			onSelectionChange={(k) => onSelectionChange(String(k))}
			selectedKey={selectedKey}
		>
			<RACTabList
				aria-label={rest["aria-label"]}
				className="flex items-end gap-6"
				data-testid={testId}
			>
				{items.map((t) => (
					<RACTab
						aria-describedby={`${base}-${t.id}`}
						// name = label only (the count is described, not named): check finds tabs with get_by_label(label, exact)
						aria-label={t.label}
						className={tabClass}
						data-testid={`${testId}-${t.id}`}
						id={t.id}
						key={t.id}
					>
						{t.label}
						<TabCount count={t.count} id={`${base}-${t.id}`} tone={t.tone} />
					</RACTab>
				))}
			</RACTabList>
		</RACTabs>
	);
}
