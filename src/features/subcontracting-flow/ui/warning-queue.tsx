"use client";

import { type ReactNode, useRef, useState } from "react";
import { ConfirmDialog } from "@/shared/ui";

/** One warning that asks "Continue?" before a save (MSG_SUB_W01 to W04). */
export interface Warning {
	/** Unique in a queue; the dialog is `dlg-<scope>`. */
	scope: string;
	title: string;
	message: ReactNode;
	confirmLabel: string;
}

/** Warnings shown one after the other. Confirming the last one runs `onDone` (the save): the user never has to press
 *  Save a second time. Cancelling, Esc or the close button drops the rest. */
export function useWarningQueue(onDone: () => void) {
	const [queue, setQueue] = useState<Warning[]>([]);
	const confirmed = useRef<string | null>(null);
	const current = queue[0];
	return {
		start(warnings: Warning[]) {
			confirmed.current = null;
			if (warnings.length === 0) onDone();
			else setQueue(warnings);
		},
		dialog: current ? (
			<ConfirmDialog
				confirmLabel={current.confirmLabel}
				data-testid={`dlg-${current.scope}`}
				isOpen
				key={current.scope}
				message={current.message}
				onConfirm={() => {
					confirmed.current = current.scope;
					const rest = queue.slice(1);
					setQueue(rest);
					if (rest.length === 0) onDone();
				}}
				onOpenChange={(open) => {
					if (open) return;
					// ConfirmDialog closes itself after onConfirm: that close is not a cancel.
					if (confirmed.current === current.scope) return;
					setQueue([]);
				}}
				title={current.title}
			/>
		) : null,
	};
}
