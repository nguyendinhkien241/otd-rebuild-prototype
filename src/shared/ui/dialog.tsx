"use client";

import { X } from "lucide-react";
import type { ReactNode } from "react";
import {
	Heading,
	Modal,
	ModalOverlay,
	Dialog as RACDialog,
} from "react-aria-components";
import { cn } from "@/shared/lib/cn";
import { IconButton } from "./icon-button";

export const overlayClass =
	"fixed inset-0 z-40 flex items-start justify-center overflow-y-auto bg-scrim/35 px-4 py-[6vh] data-[entering]:transition-opacity data-[entering]:duration-150";

export const dialogSurface =
	"flex max-h-[88vh] flex-col rounded-surface border border-line bg-paper shadow-dialog outline-none";

const widths = {
	sm: "max-w-md",
	md: "max-w-lg",
	lg: "max-w-3xl",
	xl: "max-w-6xl",
} as const;

export interface DialogProps {
	/** `dlg-<slug>` on the dialog. Wrap the body in `<div data-testid="page-<slug>">` (DialogBody does). */
	slug: string;
	title: string;
	isOpen: boolean;
	onOpenChange: (open: boolean) => void;
	children: ReactNode;
	/** xl: wide read-only tables (HistoryDialog). */
	size?: "sm" | "md" | "lg" | "xl";
	/** Backdrop click closes (default false: long forms are not lost by a stray click). Esc always closes. */
	isDismissable?: boolean;
	/** Always `dlg-<slug>` (the default). Module code writes it out: check's static lint looks for it on the tag. */
	"data-testid"?: `dlg-${string}`;
}

/** Plain modal dialog: header with title and close button, then DialogBody and DialogFooter. Use FormDialog for forms. */
export function Dialog({
	slug,
	title,
	isOpen,
	onOpenChange,
	children,
	size = "md",
	isDismissable = false,
	...rest
}: DialogProps) {
	return (
		<ModalOverlay
			className={overlayClass}
			isDismissable={isDismissable}
			isOpen={isOpen}
			onOpenChange={onOpenChange}
		>
			<Modal
				className={cn("w-full outline-none", widths[size])}
				data-testid={`modal-${slug}`}
			>
				<RACDialog
					className={dialogSurface}
					data-testid={rest["data-testid"] ?? `dlg-${slug}`}
				>
					{({ close }) => (
						<>
							<DialogHeader onClose={close} title={title} />
							{children}
						</>
					)}
				</RACDialog>
			</Modal>
		</ModalOverlay>
	);
}

export function DialogHeader({
	title,
	onClose,
}: {
	title: string;
	onClose: () => void;
}) {
	return (
		<header className="border-line flex h-14 shrink-0 items-center justify-between border-b pr-3 pl-6">
			<Heading
				className="text-fg text-heading truncate font-semibold"
				slot="title"
			>
				{title}
			</Heading>
			<IconButton
				data-testid="dialog-btn-close"
				hideTooltip
				icon={<X />}
				label="Close"
				onPress={onClose}
				size="sm"
			/>
		</header>
	);
}

/** The only part of a dialog that scrolls. `page-<slug>` marks it for tests. */
export function DialogBody({
	slug,
	children,
}: {
	slug: string;
	children: ReactNode;
}) {
	return (
		<div
			className="min-h-0 flex-1 overflow-y-auto px-6 py-5"
			data-testid={`page-${slug}`}
		>
			{children}
		</div>
	);
}

/** Bottom bar of a dialog; buttons right-aligned, destructive one first with `mr-auto` on its wrapper. */
export function DialogFooter({ children }: { children: ReactNode }) {
	return (
		<footer className="border-line flex shrink-0 items-center justify-end gap-2 border-t px-6 py-3.5">
			{children}
		</footer>
	);
}
