"use client";

import { type ReactNode, useState } from "react";
import { type FieldErrorRef, FormDialog, ReasonDialog } from "@/shared/ui";

export interface ConfigDialogProps {
	/** Slug of the dialog: `dlg-<slug>`, `page-<slug>`, `<slug>-btn-save|cancel|delete`. */
	slug: string;
	title: string;
	size?: "md" | "lg";
	/** "Fields marked * are required" (default true); off for a dialog without required fields. */
	requiredNote?: boolean;
	onOpenChange: (open: boolean) => void;
	onSubmit: () => void;
	errors: FieldErrorRef[];
	isPending?: boolean;
	/** Adds Delete (only for an existing row): name of the thing ("Office") and the row's name for the context line. */
	remove?: {
		noun: string;
		name: string;
		/** Why Delete is dimmed (`lifecycleBlock(...).delete`). */
		blocked?: string;
		/** Gets the typed reason; soft-deletes, audits and closes the dialog. */
		onConfirm: (reason: string) => void;
	};
	/** Extra footer buttons, before Cancel. */
	extraActions?: ReactNode;
	children: ReactNode;
}

/** Add/edit dialog of Firm Setup: FormDialog plus the soft-delete reason box (`ReasonDialog` slug `firm-setup-delete`). */
export function ConfigDialog({
	slug,
	title,
	size = "lg",
	requiredNote,
	onOpenChange,
	onSubmit,
	errors,
	isPending,
	remove,
	extraActions,
	children,
}: ConfigDialogProps) {
	const [deleting, setDeleting] = useState(false);
	return (
		<>
			<FormDialog
				deleteDisabledReason={remove?.blocked}
				errors={errors}
				extraActions={extraActions}
				isDeleteDisabled={Boolean(remove?.blocked)}
				isOpen
				isPending={isPending}
				onDelete={remove ? () => setDeleting(true) : undefined}
				onOpenChange={onOpenChange}
				onSubmit={onSubmit}
				requiredNote={requiredNote}
				size={size}
				slug={slug}
				submitLabel="Save"
				title={title}
			>
				{children}
				{remove?.blocked ? (
					<p className="text-caption text-fg-muted mt-5">
						Delete is not available: {remove.blocked}
					</p>
				) : null}
			</FormDialog>
			{remove ? (
				<ReasonDialog
					confirmLabel="Delete"
					isOpen={deleting}
					message={`${remove.noun}: ${remove.name}. It will no longer appear in lists and cannot be restored.`}
					onConfirm={remove.onConfirm}
					onOpenChange={setDeleting}
					slug="firm-setup-delete"
					title={`Delete ${remove.noun}: ${remove.name}`}
					tone="danger"
				/>
			) : null}
		</>
	);
}
