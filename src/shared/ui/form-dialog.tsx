"use client";

import type { ReactNode } from "react";
import {
	Modal,
	ModalOverlay,
	Dialog as RACDialog,
} from "react-aria-components";
import { cn } from "@/shared/lib/cn";
import { DialogHeader, dialogSurface, overlayClass } from "./dialog";
import { ErrorSummary, type FieldErrorRef } from "./error-summary";
import { FormFooter } from "./form-footer";
import { RequiredNote } from "./form-section";

export interface FormDialogProps {
	/** `dlg-<slug>` on the dialog, `page-<slug>` on the <form>, buttons `<slug>-btn-save|cancel|delete`. */
	slug: string;
	title: string;
	isOpen: boolean;
	onOpenChange: (open: boolean) => void;
	onSubmit: () => void;
	/** Missing or wrong fields: shown as the error summary (MSG_GLOBAL_E13) on top of the body. */
	errors?: FieldErrorRef[];
	submitLabel?: string;
	isPending?: boolean;
	onDelete?: () => void;
	/** Label of the Delete button (default "Delete"); test id stays `<slug>-btn-delete`. */
	deleteLabel?: string;
	isDeleteDisabled?: boolean;
	deleteDisabledReason?: string;
	extraActions?: ReactNode;
	/** Show "Fields marked * are required" (default true). */
	requiredNote?: boolean;
	/** md 512px · lg 768px (default). */
	size?: "md" | "lg";
	children: ReactNode;
}

/** Add/edit dialog (DESIGN.md §5 CRUD). Only the body scrolls; the footer is always visible.
 *  Esc and the close button dismiss; a backdrop click does not. Open it with `useDialogParam(slug)`. */
export function FormDialog({
	slug,
	title,
	isOpen,
	onOpenChange,
	onSubmit,
	errors,
	submitLabel,
	isPending,
	onDelete,
	deleteLabel,
	isDeleteDisabled,
	deleteDisabledReason,
	extraActions,
	requiredNote = true,
	size = "lg",
	children,
}: FormDialogProps) {
	return (
		<ModalOverlay
			className={overlayClass}
			isDismissable={false}
			isOpen={isOpen}
			onOpenChange={onOpenChange}
		>
			<Modal
				className={cn(
					"w-full outline-none",
					size === "lg" ? "max-w-3xl" : "max-w-lg",
				)}
				data-testid={`modal-${slug}`}
			>
				<RACDialog className={dialogSurface} data-testid={`dlg-${slug}`}>
					{({ close }) => (
						<>
							<DialogHeader onClose={close} title={title} />
							<form
								className="flex min-h-0 flex-1 flex-col"
								data-testid={`page-${slug}`}
								noValidate
								onSubmit={(e) => {
									e.preventDefault();
									onSubmit();
								}}
							>
								<div className="min-h-0 flex-1 overflow-y-auto px-6 py-5">
									{errors?.length ? (
										<div className="mb-5">
											<ErrorSummary errors={errors} scope={slug} />
										</div>
									) : null}
									{requiredNote ? <RequiredNote /> : null}
									{children}
								</div>
								<FormFooter
									deleteDisabledReason={deleteDisabledReason}
									deleteLabel={deleteLabel}
									extraActions={extraActions}
									isDeleteDisabled={isDeleteDisabled}
									isPending={isPending}
									onCancel={close}
									onDelete={onDelete}
									placement="dialog"
									scope={slug}
									submitLabel={submitLabel}
								/>
							</form>
						</>
					)}
				</RACDialog>
			</Modal>
		</ModalOverlay>
	);
}
