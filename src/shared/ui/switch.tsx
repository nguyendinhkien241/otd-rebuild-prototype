"use client";

import type { ReactNode } from "react";
import {
	Switch as RACSwitch,
	type SwitchProps as RACSwitchProps,
} from "react-aria-components";
import { cn } from "@/shared/lib/cn";

export interface SwitchProps
	extends Omit<RACSwitchProps, "className" | "children" | "style"> {
	children: ReactNode;
	className?: string;
	forceState?: "hover" | "focus";
	/** On the <label> root. */
	"data-testid": string;
}

/** On/off that takes effect at once (not for Yes/No fields of a form: use Checkbox). */
export function Switch({
	children,
	className,
	forceState,
	...props
}: SwitchProps) {
	return (
		<RACSwitch
			{...props}
			className={cn(
				"group min-h-control text-body text-fg flex cursor-default items-center gap-2.5 outline-none",
				className,
			)}
			data-force={forceState}
		>
			<span
				aria-hidden="true"
				className={cn(
					"bg-line-strong flex h-5 w-9 shrink-0 items-center rounded-full p-0.5 transition-colors duration-150",
					"group-is-hover:bg-line-hover group-data-[selected]:bg-primary",
					"group-is-focus:outline-2 group-is-focus:outline-accent group-is-focus:outline-offset-2",
					"group-data-[disabled]:bg-subtle",
				)}
			>
				<span className="bg-paper size-4 rounded-full transition-transform duration-150 group-data-[selected]:translate-x-4" />
			</span>
			<span className="group-data-[disabled]:text-fg-faint">{children}</span>
		</RACSwitch>
	);
}
