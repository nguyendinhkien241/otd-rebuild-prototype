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
import { Card, useCard } from "./card";
import { CountChip, type CountTone } from "./count-chip";

export interface TabsProps extends Omit<RACTabsProps, "className" | "style"> {
	/** "card": the whole block (tab list on top, hairline under it, panels below) sits in one flush Card;
	 *  a DataTable in a panel fills the card without its own outer lines. Child lists of an entity overview use it. */
	variant?: "plain" | "card";
	className?: string;
	"data-testid": string;
}

export function Tabs({ variant = "plain", className, ...props }: TabsProps) {
	const tabs = (
		<RACTabs {...props} className={cn("flex min-h-0 flex-col", className)} />
	);
	return variant === "card" ? <Card padding="none">{tabs}</Card> : tabs;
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
	const flush = useCard()?.flush;
	return (
		<RACTabList
			{...props}
			className={cn(
				"border-line flex items-end gap-6 border-b",
				flush ? "px-6" : "-mx-3 px-3",
				className,
			)}
		/>
	);
}

export const tabClass = cn(
	"group text-body text-fg-muted relative -mb-px flex h-10 cursor-default items-center gap-2 border-b-2 border-transparent font-medium transition-colors outline-none",
	"is-hover:text-fg",
	"data-[selected]:border-primary data-[selected]:text-fg",
	"is-focus:outline-2 is-focus:outline-accent is-focus:-outline-offset-2",
	"data-[disabled]:text-fg-faint",
);

/** Count chip of a tab: visible, outside the accessible name (aria-hidden), linked as the description.
 *  The tint follows the level (`tone`); a neutral count of the selected tab turns brand green. */
export function TabCount({
	id,
	count,
	tone = "neutral",
}: {
	id: string;
	count: number;
	tone?: CountTone;
}) {
	return (
		<CountChip
			aria-hidden
			className={
				tone === "neutral"
					? "group-data-[selected]:bg-primary-bg group-data-[selected]:text-primary-fg"
					: undefined
			}
			count={count}
			id={id}
			tone={tone}
		/>
	);
}

export interface TabProps
	extends Omit<RACTabProps, "className" | "children" | "style"> {
	id: string;
	children: ReactNode;
	/** Shown after the label; never part of the tab name. */
	count?: number;
	/** Level of the count (default neutral). */
	countTone?: CountTone;
	forceState?: "hover" | "focus";
	"data-testid": string;
}

/** Underline tab. Selected: ink label and a 2px brand green rule. */
export function Tab({
	children,
	count,
	countTone,
	forceState,
	...props
}: TabProps) {
	const countId = useId();
	return (
		<RACTab
			{...props}
			aria-describedby={count === undefined ? undefined : countId}
			className={tabClass}
			data-force={forceState}
		>
			{children}
			{count === undefined ? null : (
				<TabCount count={count} id={countId} tone={countTone} />
			)}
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
