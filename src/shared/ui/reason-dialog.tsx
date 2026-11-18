"use client";

import { type ReactNode, useState } from "react";
import {
	Modal,
	ModalOverlay,
	Dialog as RACDialog,
} from "react-aria-components";
import { msg } from "@/shared/lib/messages";
import { Button } from "./button";
import {
	DialogFooter,
	DialogHeader,
	dialogSurface,
	overlayClass,
} from "./dialog";
import { ErrorSummary, type FieldErrorRef } from "./error-summary";
import { RequiredNote } from "./form-section";
import { TextField } from "./text-field";

export interface ReasonDialogProps {
	/** `dlg-<slug>` on the dialog, `page-<slug>` on the form, `input-<slug>-reason`, `<slug>-btn-cancel|confirm`. */
	slug: string;
	title: string;
	/** Question or context above the field (a `msg("MSG_…")` when the spec has one). */
	message?: ReactNode;
	confirmLabel: string;
	/** "danger": destructive (void, delete, NSF). Confirm is danger-solid and the dialog is role=alertdialog. */
	tone?: "danger" | "default";
	isOpen: boolean;
	onOpenChange: (open: boolean) => void;
	/** Gets the trimmed reason. The dialog closes afterwards, unless this returns `false` (keep it open). */
	onConfirm: (reason: string) => unknown;
	/** Warning shown above the field (a Banner). */
	notice?: ReactNode;
	/** Error summary title when Reason is empty. Default MSG_GLOBAL_E13; deleting a ticket passes MSG_GLOBAL_E01. */
	requiredMessage?: string;
}

/** Confirmation that needs a reason (void, soft delete, NSF…): one required "Reason" field, focus starts in it.
 *  Esc and the close button dismiss; a backdrop click does not (the typed reason is kept). Opened by state. */
export function ReasonDialog({
	slug,
	title,
	tone = "default",
	isOpen,
	onOpenChange,
	...rest
}: ReasonDialogProps) {
	return (
		<ModalOverlay
			className={overlayClass}
			isDismissable={false}
			isOpen={isOpen}
			onOpenChange={onOpenChange}
		>
			<Modal
				className="w-full max-w-lg outline-none"
				data-testid={`modal-${slug}`}
			>
				<RACDialog
					className={dialogSurface}
					data-testid={`dlg-${slug}`}
					role={tone === "danger" ? "alertdialog" : "dialog"}
				>
					{({ close }) => (
						<>
							<DialogHeader onClose={close} title={title} />
							<ReasonForm close={close} slug={slug} tone={tone} {...rest} />
						</>
					)}
				</RACDialog>
			</Modal>
		</ModalOverlay>
	);
}

/** Mounted on open, so the reason starts empty each time. */
function ReasonForm({
	slug,
	message,
	confirmLabel,
	tone,
	onConfirm,
	notice,
	requiredMessage,
	close,
}: Omit<ReasonDialogProps, "title" | "isOpen" | "onOpenChange"> & {
	close: () => void;
}) {
	const [reason, setReason] = useState("");
	const [errors, setErrors] = useState<FieldErrorRef[]>([]);
	const field = `input-${slug}-reason`;
	const submit = () => {
		const value = reason.trim();
		if (!value) {
			setErrors([{ field, label: "Reason" }]);
			return;
		}
		if (onConfirm(value) !== false) close();
	};
	return (
		<form
			className="flex min-h-0 flex-1 flex-col"
			data-testid={`page-${slug}`}
			noValidate
			onSubmit={(e) => {
				e.preventDefault();
				submit();
			}}
		>
			<div className="flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto px-6 py-5">
				{errors.length ? (
					<ErrorSummary
						errors={errors}
						scope={slug}
						title={requiredMessage ?? msg("MSG_GLOBAL_E13")}
					/>
				) : null}
				{message ? <div className="text-body text-fg-2">{message}</div> : null}
				{notice}
				<div>
					<RequiredNote />
					<TextField
						autoFocus
						data-testid={field}
						isInvalid={errors.length > 0}
						isRequired
						label="Reason"
						multiline
						onChange={(v) => {
							setReason(v);
							if (errors.length && v.trim()) setErrors([]);
						}}
						value={reason}
					/>
				</div>
			</div>
			<DialogFooter>
				<Button
					data-testid={`${slug}-btn-cancel`}
					onPress={close}
					variant="secondary"
				>
					Cancel
				</Button>
				<Button
					data-testid={`${slug}-btn-confirm`}
					type="submit"
					variant={tone === "danger" ? "danger-solid" : "primary"}
				>
					{confirmLabel}
				</Button>
			</DialogFooter>
		</form>
	);
}
