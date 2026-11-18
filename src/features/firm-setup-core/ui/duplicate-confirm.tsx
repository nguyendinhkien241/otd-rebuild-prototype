"use client";

import { msg } from "@/shared/lib/messages";
import { ConfirmDialog } from "@/shared/ui";

/** MSG_FIRM_W01: the name already exists on an active item of the list; the user may save anyway (BR-FIRM-07). */
export function DuplicateConfirm({
	name,
	isOpen,
	onOpenChange,
	onConfirm,
}: {
	/** Name that is already in the list, for the title ("Duplicate name: Oshawa"). */
	name: string;
	isOpen: boolean;
	onOpenChange: (open: boolean) => void;
	onConfirm: () => void;
}) {
	return (
		<ConfirmDialog
			confirmLabel="Save anyway"
			data-testid="dlg-firm-setup-duplicate"
			isOpen={isOpen}
			message={msg("MSG_FIRM_W01")}
			onConfirm={onConfirm}
			onOpenChange={onOpenChange}
			title={`Duplicate name: ${name}`}
		/>
	);
}
