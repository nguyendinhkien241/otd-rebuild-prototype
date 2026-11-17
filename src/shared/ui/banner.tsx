import { CircleAlert, Info, TriangleAlert } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/shared/lib/cn";

export type BannerTone = "warning" | "danger" | "info";

const tones: Record<BannerTone, { box: string; icon: ReactNode }> = {
	info: {
		box: "border-line bg-rail text-fg-2",
		icon: <Info className="text-fg-muted size-4" strokeWidth={1.75} />,
	},
	warning: {
		box: "border-warning-line bg-warning-bg text-warning",
		icon: <TriangleAlert className="size-4" strokeWidth={1.75} />,
	},
	danger: {
		box: "border-danger-line bg-danger-bg text-danger",
		icon: <CircleAlert className="size-4" strokeWidth={1.75} />,
	},
};

export interface BannerProps {
	tone: BannerTone;
	title?: ReactNode;
	children?: ReactNode;
	/** One button (secondary or ghost) on the right. */
	action?: ReactNode;
	role?: "alert" | "status";
	className?: string;
	tabIndex?: number;
	/** `banner-<slug>`. */
	"data-testid": string;
}

/** Message that sits in the page (a blocking BR, a warning MSG). One surface: tinted fill, hairline border, no nested boxes. */
export function Banner({
	tone,
	title,
	children,
	action,
	role = "status",
	className,
	tabIndex,
	...rest
}: BannerProps) {
	const t = tones[tone];
	return (
		<div
			className={cn(
				"rounded-control flex items-start gap-3 border px-4 py-3 outline-none",
				t.box,
				className,
			)}
			data-testid={rest["data-testid"]}
			data-tone={tone}
			role={role}
			tabIndex={tabIndex}
		>
			<span aria-hidden="true" className="mt-0.5 shrink-0">
				{t.icon}
			</span>
			<div className="text-body min-w-0 flex-1">
				{title ? <div className="font-medium">{title}</div> : null}
				{children ? (
					<div className={cn(Boolean(title) && "mt-1")}>{children}</div>
				) : null}
			</div>
			{action ? <div className="-my-1 shrink-0">{action}</div> : null}
		</div>
	);
}
