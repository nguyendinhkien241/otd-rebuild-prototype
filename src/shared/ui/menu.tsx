"use client";

import type { ReactNode } from "react";
import {
	Header,
	Popover,
	Menu as RACMenu,
	MenuItem as RACMenuItem,
	type MenuItemProps as RACMenuItemProps,
	type MenuProps as RACMenuProps,
	MenuSection as RACMenuSection,
	MenuTrigger as RACMenuTrigger,
	type MenuTriggerProps as RACMenuTriggerProps,
	Text,
} from "react-aria-components";
import { cn } from "@/shared/lib/cn";

/** Wraps a trigger button (IconButton, Button) followed by its Menu; the menu opens in a popover. */
export function MenuTrigger(props: RACMenuTriggerProps) {
	return <RACMenuTrigger {...props} />;
}

export interface MenuProps<T extends object>
	extends Omit<RACMenuProps<T>, "className" | "style"> {
	"aria-label": string;
	className?: string;
	placement?: "bottom start" | "bottom end" | "top start" | "top end";
	/** Render the list in the page instead of a popover (/_kit specimens). */
	standalone?: boolean;
	"data-testid": string;
}

const surface =
	"rounded-control border border-line bg-paper shadow-popover outline-none";

/** Menu list. Inside MenuTrigger it opens in a popover; `standalone` shows it in place. */
export function Menu<T extends object>({
	className,
	placement = "bottom end",
	standalone,
	...props
}: MenuProps<T>) {
	const list = (
		<RACMenu
			{...props}
			className={cn("min-w-48 p-1 outline-none", className)}
		/>
	);
	if (standalone) return <div className={cn(surface, "w-fit")}>{list}</div>;
	return (
		<Popover
			className={cn(surface, "overflow-auto")}
			offset={4}
			placement={placement}
		>
			{list}
		</Popover>
	);
}

export interface MenuItemProps
	extends Omit<RACMenuItemProps, "className" | "children" | "style"> {
	children: ReactNode;
	/** Why the item is unavailable (with `isDisabled`): shown under the label and linked with aria-describedby. */
	disabledReason?: string;
	/** Destructive action: danger text. */
	danger?: boolean;
	icon?: ReactNode;
	"data-testid": string;
}

/** One menu row (32px). A disabled row shows its reason. */
export function MenuItem({
	children,
	disabledReason,
	danger,
	icon,
	...props
}: MenuItemProps) {
	const showReason = Boolean(props.isDisabled && disabledReason);
	return (
		<RACMenuItem
			{...props}
			className={cn(
				"min-h-menu-item rounded-badge text-body flex cursor-default items-start gap-2.5 px-2.5 py-1.5 outline-none",
				danger
					? "text-danger data-[focused]:bg-danger-bg"
					: "text-fg data-[focused]:bg-hover",
				"data-[disabled]:text-fg-faint data-[disabled]:cursor-not-allowed",
			)}
			textValue={
				props.textValue ?? (typeof children === "string" ? children : undefined)
			}
		>
			{icon ? (
				<span
					aria-hidden="true"
					className="text-fg-muted mt-0.5 flex size-4 shrink-0 items-center justify-center [&_svg]:size-4"
				>
					{icon}
				</span>
			) : null}
			<span className="flex min-w-0 flex-col">
				<Text slot="label">{children}</Text>
				{showReason ? (
					<Text
						className="text-caption text-fg-muted max-w-64"
						slot="description"
					>
						{disabledReason}
					</Text>
				) : null}
			</span>
		</RACMenuItem>
	);
}

/** Group of menu items with an optional heading; hairline between groups. */
export function MenuGroup({
	title,
	children,
}: {
	title?: string;
	children: ReactNode;
}) {
	return (
		<RACMenuSection className="[&:not(:first-child)]:border-line [&:not(:first-child)]:mt-1 [&:not(:first-child)]:border-t [&:not(:first-child)]:pt-1">
			{title ? (
				<Header className="text-caption text-fg-muted px-2.5 pt-1.5 pb-1 font-medium">
					{title}
				</Header>
			) : null}
			{children}
		</RACMenuSection>
	);
}
