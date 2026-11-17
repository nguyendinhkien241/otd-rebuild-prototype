"use client";

import { useEffect, useRef, useState } from "react";
import { msg } from "@/shared/lib/messages";

/** What to do with an optional date/time field the user leaves with some segments empty:
 *  `"revert"` puts the last complete value back (default), `"clear"` empties the field. */
export type IncompleteMode = "revert" | "clear";

interface Options {
	value: unknown;
	defaultValue: unknown;
	onChange: ((v: never) => void) | undefined;
	isRequired?: boolean;
	mode?: IncompleteMode;
	label?: string;
}

/** Guards the date and time fields against half-cleared segments.
 *
 *  React Aria keeps the old value when the user clears only some segments (clear the month of
 *  "2026-06-24" and `onChange` never fires), so a required field never became empty and an
 *  optional one silently kept a date that was no longer on screen. This hook watches focus
 *  leaving the field's segment group and, if some but not all segments are empty:
 *  - required: reports `null` through `onChange` and returns an error text
 *    ("<label> is not in a valid format.", MSG_GLOBAL_E31) until the field is completed;
 *  - optional: `"revert"` remounts the field with the last complete value, `"clear"` reports
 *    `null` and empties it.
 *  Focus moving to the calendar button or its popover is not "leaving". The hook makes the field
 *  controlled internally, so callers may still use `value` or `defaultValue`. */
export function useIncompleteGuard({
	value,
	defaultValue,
	onChange,
	isRequired,
	mode = "revert",
	label,
}: Options) {
	const controlled = value !== undefined;
	const [inner, setInner] = useState<unknown>(defaultValue ?? null);
	const current = controlled ? value : inner;
	const [epoch, setEpoch] = useState(0);
	const [incomplete, setIncomplete] = useState(false);
	const [el, setEl] = useState<HTMLElement | null>(null);
	const open = useRef(false);
	const report = onChange as ((v: unknown) => void) | undefined;
	const latest = useRef({ current, controlled, isRequired, mode, report });
	latest.current = { current, controlled, isRequired, mode, report };

	const change = (v: unknown) => {
		if (!controlled) setInner(v);
		if (v != null) setIncomplete(false);
		report?.(v);
	};

	// the value was set from outside (form reset): the old complaint no longer applies
	useEffect(() => {
		if (current != null) setIncomplete(false);
	}, [current]);

	useEffect(() => {
		if (!el) return;
		const onFocusOut = (e: FocusEvent) => {
			const next = e.relatedTarget as Node | null;
			if ((next && el.contains(next)) || open.current) return;
			const segments = Array.from(el.querySelectorAll('[role="spinbutton"]'));
			const empty = segments.filter((s) =>
				s.hasAttribute("data-placeholder"),
			).length;
			const l = latest.current;
			// partly empty, or all empty while React Aria still holds the old value
			if (!(empty > 0 && (empty < segments.length || l.current != null)))
				return;
			if (l.isRequired) {
				setIncomplete(true);
				if (l.current != null) {
					if (!l.controlled) setInner(null);
					l.report?.(null);
				}
			} else {
				if (l.mode === "clear" && l.current != null) {
					if (!l.controlled) setInner(null);
					l.report?.(null);
				}
				setEpoch((n) => n + 1);
			}
		};
		el.addEventListener("focusout", onFocusOut);
		return () => el.removeEventListener("focusout", onFocusOut);
	}, [el]);

	return {
		/** pass as `value` (null = empty) */
		value: current ?? null,
		onChange: change,
		/** pass as `key` so "revert" can reset the segments */
		epoch,
		/** pass as `ref` of the segment group */
		ref: setEl,
		/** pass as `onOpenChange` of a picker with a popover (not for TimeField) */
		onOpenChange: (isOpen: boolean) => {
			open.current = isOpen;
		},
		error: incomplete
			? label
				? `${label} ${msg("MSG_GLOBAL_E31")}`
				: "Enter a complete value."
			: undefined,
	};
}
