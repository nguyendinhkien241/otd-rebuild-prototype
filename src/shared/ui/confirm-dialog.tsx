"use client";

import type { ReactNode } from "react";
import {
	Heading,
	Modal,
	ModalOverlay,
	Dialog as RACDialog,
} from "react-aria-components";
import { Button } from "./button";
import { overlayClass } from "./dialog";

export interface ConfirmDialogProps {
	title: string;
	message: ReactNode;
	confirmLabel: string;
	isOpen: boolean;
	onOpenChange: (open: boolean) => void;
	onConfirm: () => void;
	/** "danger": the confirm button is danger-solid (the only place it is allowed). */
	tone?: "danger" | "default";
	/** `dlg-<scope>`; buttons `<scope>-btn-cancel` and `<scope>-btn-confirm`. */
	"data-testid": string;
}

/** Confirmation before a destructive or irreversible action (role=alertdialog; name from `title`). */
export function ConfirmDialog({
	title,
	message,
	confirmLabel,
	isOpen,
	onOpenChange,
	onConfirm,
	tone = "default",
	...rest
}: ConfirmDialogProps) {
	const testId = rest["data-testid"];
	const scope = testId.startsWith("dlg-") ? testId.slice(4) : testId;
	return (
		<ModalOverlay
			className={overlayClass}
			isDismissable
			isOpen={isOpen}
			onOpenChange={onOpenChange}
		>
			<Modal
				className="mt-[12vh] w-full max-w-md outline-none"
				data-testid={`modal-${scope}`}
			>
				<RACDialog
					className="rounded-surface border-line bg-paper shadow-dialog border p-6 outline-none"
					data-testid={testId}
					role="alertdialog"
				>
					{({ close }) => (
						<>
							<Heading
								className="text-fg text-heading font-semibold"
								slot="title"
							>
								{title}
							</Heading>
							<div className="text-body text-fg-2 mt-2">{message}</div>
							<div className="mt-6 flex justify-end gap-2">
								{/* focus starts on Cancel for every tone: Enter never confirms a destructive action by accident */}
								<Button
									autoFocus
									data-testid={`${scope}-btn-cancel`}
									onPress={close}
									variant="secondary"
								>
									Cancel
								</Button>
								<Button
									data-testid={`${scope}-btn-confirm`}
									onPress={() => {
										onConfirm();
										close();
									}}
									variant={tone === "danger" ? "danger-solid" : "primary"}
								>
									{confirmLabel}
								</Button>
							</div>
						</>
					)}
				</RACDialog>
			</Modal>
		</ModalOverlay>
	);
}
