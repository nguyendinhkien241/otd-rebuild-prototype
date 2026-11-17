"use client";

import { type ReactNode, useId } from "react";
import {
	Tab as RACTab,
	TabList as RACTabList,
	type TabListProps as RACTabListProps,
	TabPanel as RACTabPanel,
	type TabPanelProps as RACTabPanelProps,
	type TabProps as RACTabProps,
	Tabs as RACTabs,
	type TabsProps as RACTabsProps,
} from "react-aria-components";
import { cn } from "@/shared/lib/cn";

export interface TabsProps extends Omit<RACTabsProps, "className" | "style"> {
	className?: string;
	"data-testid": string;
}

export function Tabs({ className, ...props }: TabsProps) {
	return (
		<RACTabs {...props} className={cn("flex min-h-0 flex-col", className)} />
	);
}

export interface TabListProps<T>
	extends Omit<RACTabListProps<T>, "className" | "style"> {
	"aria-label": string;
	className?: string;
}

/** Row of underline tabs on a hairline. */
export function TabList<T extends object>({
	className,
	...props
}: TabListProps<T>) {
	return (
		<RACTabList
			{...props}
			className={cn(
				"border-line -mx-3 flex items-end gap-6 border-b px-3",
				className,
			)}
		/>
	);
}

export const tabClass = cn(
	"group text-body text-fg-muted relative -mb-px flex h-10 cursor-default items-center gap-2 border-b-2 border-transparent font-medium transition-colors outline-none",
	"is-hover:text-fg",
	"data-[selected]:border-accent data-[selected]:text-fg",
	"is-focus:outline-2 is-focus:outline-accent is-focus:-outline-offset-2",
	"data-[disabled]:text-fg-faint",
);

/** Count chip of a tab: visible, outside the accessible name (aria-hidden), linked as the description. */
export function TabCount({ id, count }: { id: string; count: number }) {
	return (
		<span
			aria-hidden="true"
			className="rounded-badge bg-subtle text-caption text-fg-muted group-data-[selected]:text-fg px-1.5 font-medium tabular-nums"
			id={id}
		>
			{count}
		</span>
	);
}

export interface TabProps
	extends Omit<RACTabProps, "className" | "children" | "style"> {
	id: string;
	children: ReactNode;
	/** Shown after the label; never part of the tab name. */
	count?: number;
	forceState?: "hover" | "focus";
	"data-testid": string;
}

/** Underline tab. Selected: ink label and a 2px cobalt rule. */
export function Tab({ children, count, forceState, ...props }: TabProps) {
	const countId = useId();
	return (
		<RACTab
			{...props}
			aria-describedby={count === undefined ? undefined : countId}
			className={tabClass}
			data-force={forceState}
		>
			{children}
			{count === undefined ? null : <TabCount count={count} id={countId} />}
		</RACTab>
	);
}

export function TabPanel({
	className,
	...props
}: Omit<RACTabPanelProps, "className" | "style"> & { className?: string }) {
	return (
		<RACTabPanel {...props} className={cn("min-h-0 outline-none", className)} />
	);
}
