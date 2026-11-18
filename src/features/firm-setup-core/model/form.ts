"use client";

import { useState } from "react";
import { type FieldErrorRef, focusField } from "@/shared/ui";

/** One problem of a form field. No `message`: the field is simply missing (red border plus the error summary,
 *  as everywhere else). With a `message`: a format or rule error, shown under the field too. */
export interface FieldIssue {
	/** `data-testid` of the control. */
	field: string;
	/** Label, word for word. */
	label: string;
	message?: string;
}

/** Issues of a form, keyed by the draft key. `summary` goes to the `errors` of FormDialog / FormPage. */
export function useFieldIssues() {
	const [issues, setIssues] = useState<Record<string, FieldIssue>>({});
	return {
		// the summary lists the missing fields (its title says so); rule errors sit under their field
		summary: Object.values(issues)
			.filter((i) => !i.message)
			.map<FieldErrorRef>(({ field, label }) => ({ field, label })),
		hasAny: Object.keys(issues).length > 0,
		replace: (next: Record<string, FieldIssue>) => {
			setIssues(next);
			const all = Object.values(next);
			// no summary to take the focus: go to the first field with a rule error
			const first = all[0];
			if (first && all.every((i) => i.message))
				setTimeout(() => focusField(first.field), 0);
		},
		/** Clears the issue of a field that was edited. */
		clear: (key: string) =>
			setIssues((cur) => {
				if (!cur[key]) return cur;
				const { [key]: _gone, ...rest } = cur;
				return rest;
			}),
		/** Props for a field: `{...f.props("name")}`. */
		props: (key: string) => ({
			isInvalid: Boolean(issues[key]),
			error: issues[key]?.message,
		}),
	};
}

/** Labels of the mock may carry a long dash ("Refund — cash"); the interface does not use one. */
export const plainLabel = (s: string): string => s.replace(/\s[—–]\s/g, ": ");

export const EMAIL_FORMAT = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** `a1a1a1` to `A1A 1A1`; undefined when it is not a Canadian postal code. */
export function normalizePostal(value: string): string | undefined {
	const s = value.toUpperCase().replace(/\s+/g, "");
	return /^[A-Z]\d[A-Z]\d[A-Z]\d$/.test(s)
		? `${s.slice(0, 3)} ${s.slice(3)}`
		: undefined;
}

/** `(416) 555 0123 ext 45` to `416-555-0123 x45`; undefined when it is not 10 digits. */
export function normalizePhone(value: string): string | undefined {
	const m = value.trim().match(/^(.*?)(?:\s*(?:x|ext\.?)\s*(\d+))?$/i);
	const digits = (m?.[1] ?? "").replace(/\D/g, "");
	if (digits.length !== 10) return undefined;
	const base = `${digits.slice(0, 3)}-${digits.slice(3, 6)}-${digits.slice(6)}`;
	return m?.[2] ? `${base} x${m[2]}` : base;
}
