"use client";

import type { ReactNode } from "react";
import { cn } from "@/shared/lib/cn";
import { Button } from "./button";

export interface FormFooterProps {
	/** Test id scope: `<scope>-btn-save|cancel|delete`. */
	scope: string;
	onCancel: () => void;
	submitLabel?: string;
	isPending?: boolean;
	/** Adds Delete (danger outline) at the far left; usually opens a ConfirmDialog or ReasonDialog. */
	onDelete?: () => void;
	/** Label of that button (default "Delete", e.g. "Cancel Request"); its test id stays `<scope>-btn-delete`. */
	deleteLabel?: string;
	isDeleteDisabled?: boolean;
	deleteDisabledReason?: string;
	/** Other buttons (Complete, Reopen…), placed before Cancel. */
	extraActions?: ReactNode;
	/** "page" (default): sticks to the bottom of the scroll area. "dialog": plain bottom bar. */
	placement?: "page" | "dialog";
	className?: string;
}

/** Form footer: [Delete] … [extra] [Cancel] [Save]. Save submits the enclosing <form> and is the primary. */
export function FormFooter({
	scope,
	onCancel,
	submitLabel = "Save",
	isPending,
	onDelete,
	deleteLabel = "Delete",
	isDeleteDisabled,
	deleteDisabledReason,
	extraActions,
	placement = "page",
	className,
}: FormFooterProps) {
	return (
		<footer
			className={cn(
				"border-line bg-paper flex shrink-0 items-center gap-2 border-t",
				placement === "page"
					? "-mx-page px-page sticky bottom-0 z-10 mt-8 py-4"
					: "px-6 py-3.5",
				className,
			)}
		>
			{onDelete ? (
				<div className="mr-auto">
					<Button
						data-testid={`${scope}-btn-delete`}
						disabledReason={deleteDisabledReason}
						isDisabled={isDeleteDisabled}
						onPress={onDelete}
						variant="danger"
					>
						{deleteLabel}
					</Button>
				</div>
			) : (
				<div className="mr-auto" />
			)}
			{extraActions}
			<Button
				data-testid={`${scope}-btn-cancel`}
				onPress={onCancel}
				variant="secondary"
			>
				Cancel
			</Button>
			<Button
				data-testid={`${scope}-btn-save`}
				isPending={isPending}
				type="submit"
				variant="primary"
			>
				{submitLabel}
			</Button>
		</footer>
	);
}
