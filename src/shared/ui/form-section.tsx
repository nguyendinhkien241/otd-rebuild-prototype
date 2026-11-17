import type { ReactNode } from "react";
import { cn } from "@/shared/lib/cn";

/** Titled group of form fields on a 6-column grid; one hairline between groups, no boxes. */
export function FormSection({
	title,
	children,
	className,
}: {
	title?: string;
	children: ReactNode;
	className?: string;
}) {
	return (
		<section
			className={cn(
				"border-line mt-6 border-t pt-5 first-of-type:mt-0 first-of-type:border-t-0 first-of-type:pt-0",
				className,
			)}
		>
			{title ? (
				<h3 className="text-body text-fg mb-4 font-semibold">{title}</h3>
			) : null}
			<div className="grid grid-cols-6 gap-x-5 gap-y-4">{children}</div>
		</section>
	);
}

const spans: Record<2 | 3 | 4 | 6, string> = {
	2: "col-span-2",
	3: "col-span-3",
	4: "col-span-4",
	6: "col-span-6",
};

/** Width of one field inside a FormSection: 2, 3, 4 or 6 of the 6 columns. */
export function FieldSpan({
	span,
	children,
}: {
	span: 2 | 3 | 4 | 6;
	children: ReactNode;
}) {
	return <div className={cn("min-w-0", spans[span])}>{children}</div>;
}

/** Non-editable value inside a form (e.g. "File #" assigned on save): rail background, no border. */
export function ReadOnlyField({
	label,
	children,
	mono,
}: {
	label: string;
	children: ReactNode;
	mono?: boolean;
}) {
	return (
		<div className="flex min-w-0 flex-col gap-1.5">
			<span className="text-caption text-fg-2 font-medium">{label}</span>
			<div
				className={cn(
					"h-control rounded-control bg-rail text-body text-fg-2 flex items-center px-3",
					mono && "font-mono tabular-nums",
				)}
			>
				{children}
			</div>
		</div>
	);
}

/** "Fields marked * are required" line at the top of a form. */
export function RequiredNote() {
	return (
		<p className="text-caption text-fg-muted mb-5">
			Fields marked * are required
		</p>
	);
}
