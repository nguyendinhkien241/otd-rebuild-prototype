"use client";

import { LoaderCircle } from "lucide-react";
import { type ReactNode, useId } from "react";
import {
	Button as RACButton,
	type ButtonProps as RACButtonProps,
} from "react-aria-components";
import { cn } from "@/shared/lib/cn";

export type ButtonVariant =
	| "primary"
	| "secondary"
	| "ghost"
	| "danger"
	| "danger-solid";
export type ButtonSize = "sm" | "md" | "icon" | "icon-sm";
/** /_kit only: render an interaction state statically. */
export type ForceState = "hover" | "focus" | "pressed";

export interface ButtonProps
	extends Omit<RACButtonProps, "className" | "children" | "style"> {
	/** Default "secondary". Rendered as `data-variant` on the element with role=button. */
	variant?: ButtonVariant;
	/** sm 32px · md 36px · icon 36×36 · icon-sm 32×32 (DESIGN.md §4). */
	size?: ButtonSize;
	className?: string;
	children?: ReactNode;
	/** Why the button is unavailable (with `isDisabled`). The wrapper carries a `title`; a visually hidden copy is linked with aria-describedby. */
	disabledReason?: string;
	/** Saving or working: shows a spinner and blocks presses without losing focus. */
	isPending?: boolean;
	forceState?: ForceState;
	"data-testid": string;
}

const base =
	"relative inline-flex shrink-0 cursor-default select-none items-center justify-center gap-2 whitespace-nowrap font-medium text-body outline-none transition-[background-color,border-color,color,transform] duration-150 ease-out is-focus:outline-2 is-focus:outline-accent is-focus:outline-offset-2 is-pressed:translate-y-px data-[disabled]:translate-y-0 data-[pending]:cursor-wait";

const variants: Record<ButtonVariant, string> = {
	primary:
		"rounded-control bg-primary text-on-primary is-hover:bg-primary-hover is-pressed:bg-primary-pressed data-[disabled]:bg-subtle data-[disabled]:text-fg-faint",
	secondary:
		"rounded-control border border-line-strong bg-paper text-fg is-hover:border-line-hover is-hover:bg-hover data-[disabled]:border-line data-[disabled]:bg-paper data-[disabled]:text-fg-faint",
	ghost:
		"rounded-control text-fg-2 is-hover:bg-hover is-pressed:bg-subtle is-hover:text-fg data-[disabled]:bg-transparent data-[disabled]:text-fg-faint",
	danger:
		"rounded-control border border-danger-line bg-paper text-danger is-hover:border-danger is-hover:bg-danger-bg data-[disabled]:border-line data-[disabled]:text-fg-faint",
	"danger-solid":
		"rounded-control bg-danger text-white is-hover:bg-danger-hover data-[disabled]:bg-subtle data-[disabled]:text-fg-faint",
};

const sizes: Record<ButtonSize, string> = {
	md: "h-control px-3.5",
	sm: "h-8 px-2.5",
	icon: "size-control",
	"icon-sm": "size-8",
};

/** The one button of the app. One `primary` per page or dialog; `danger-solid` only inside ConfirmDialog and a
 *  ReasonDialog with tone="danger" (both role=alertdialog). */
export function Button({
	variant = "secondary",
	size = "md",
	className,
	children,
	disabledReason,
	isPending,
	forceState,
	isDisabled,
	...props
}: ButtonProps) {
	const reasonId = useId();
	const showReason = Boolean(isDisabled && disabledReason);
	const describedBy = [
		props["aria-describedby"],
		showReason ? reasonId : undefined,
	]
		.filter(Boolean)
		.join(" ");
	const button = (
		<RACButton
			{...props}
			aria-describedby={describedBy || undefined}
			className={cn(base, variants[variant], sizes[size], className)}
			data-force={forceState}
			data-variant={variant}
			isDisabled={isDisabled}
			isPending={isPending}
		>
			{isPending ? (
				<LoaderCircle
					aria-hidden="true"
					className="size-4 animate-spin"
					strokeWidth={1.75}
				/>
			) : null}
			{children}
		</RACButton>
	);
	if (!showReason) return button;
	return (
		<span className="inline-flex" title={disabledReason}>
			{button}
			<span className="sr-only" id={reasonId}>
				{disabledReason}
			</span>
		</span>
	);
}
