"use client";

import { type ReactNode, useState } from "react";
import { ConfirmDialog } from "@/shared/ui";

export interface Prompt {
	/** Unique in the queue; also the dialog's test id: `dlg-<id>`. */
	id: string;
	title: string;
	message: string;
	confirmLabel: string;
	/** Runs when the answer is yes. "No" and Esc just move on to the next prompt. */
	onConfirm: () => void;
}

/** Yes/no questions that follow one another (after saving a new ticket, after New Court Date): the next box opens only
 *  after the previous one has closed (plan/cases.md "Xác nhận có/không"). Render `node` once in the page. */
export function usePromptQueue(): {
	ask: (prompts: Prompt[]) => void;
	node: ReactNode;
} {
	const [queue, setQueue] = useState<Prompt[]>([]);
	const current = queue[0];
	return {
		ask: (prompts) => setQueue((q) => [...q, ...prompts]),
		node: current ? (
			<ConfirmDialog
				confirmLabel={current.confirmLabel}
				data-testid={`dlg-${current.id}`}
				isOpen
				key={current.id}
				message={current.message}
				onConfirm={current.onConfirm}
				onOpenChange={(open) => {
					if (!open) setQueue((q) => q.slice(1));
				}}
				title={current.title}
			/>
		) : null,
	};
}
