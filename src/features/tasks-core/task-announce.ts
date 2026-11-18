"use client";

import { useEffect, useRef } from "react";

type Listener = (taskId: string) => string | undefined;
const listeners = new Set<Listener>();

/** A task was just saved: the dialog tells the list page, which makes sure the task is visible
 *  (widget and page never import each other, so they meet here). Returns a short sentence about what the page
 *  changed to show it (for one combined toast), or undefined when nothing changed. */
export function announceTask(taskId: string): string | undefined {
	let note: string | undefined;
	for (const l of listeners) note = l(taskId) ?? note;
	return note;
}

/** Listen for `announceTask` while the component is mounted. */
export function useTaskAnnouncement(listener: Listener): void {
	const ref = useRef(listener);
	ref.current = listener;
	useEffect(() => {
		const fn: Listener = (id) => ref.current(id);
		listeners.add(fn);
		return () => {
			listeners.delete(fn);
		};
	}, []);
}
