"use client";

import { useEffect, useRef } from "react";
import { msg } from "@/shared/lib/messages";
import { Banner } from "./banner";
import { Link } from "./link";

export interface FieldErrorRef {
	/** `data-testid` of the field control (what the label points to). */
	field: string;
	/** The field label, word for word. */
	label: string;
}

/** Focus the control behind a test id: the element itself when focusable, else its first focusable descendant. */
export function focusField(testId: string) {
	const el = document.querySelector<HTMLElement>(
		`[data-testid="${CSS.escape(testId)}"]`,
	);
	if (!el) return;
	const focusable = el.matches("input,textarea,select,button,[tabindex]")
		? el
		: el.querySelector<HTMLElement>(
				"input:not([type=hidden]),textarea,select,button,[role=spinbutton],[tabindex]",
			);
	(focusable ?? el).focus();
	(focusable ?? el).scrollIntoView({ block: "center", behavior: "smooth" });
}

/** Error summary on top of a form (MSG_GLOBAL_E13 + one link per missing or wrong field).
 *  `banner-<scope>-errors`; links `<scope>-errors-<field>`. Takes focus when it appears. */
export function ErrorSummary({
	scope,
	errors,
	title = msg("MSG_GLOBAL_E13"),
	autoFocus = true,
}: {
	scope: string;
	errors: FieldErrorRef[];
	title?: string;
	/** Move focus to the summary when it appears (default true; off for static specimens). */
	autoFocus?: boolean;
}) {
	const ref = useRef<HTMLDivElement>(null);
	const count = errors.length;
	useEffect(() => {
		if (autoFocus && count > 0)
			ref.current?.querySelector<HTMLElement>("[role=alert]")?.focus();
	}, [count, autoFocus]);
	if (count === 0) return null;
	return (
		<div ref={ref}>
			<Banner
				data-testid={`banner-${scope}-errors`}
				role="alert"
				tabIndex={-1}
				title={title}
				tone="danger"
			>
				<ul className="flex flex-col gap-0.5">
					{errors.map((e) => (
						<li key={e.field}>
							<Link
								className="text-danger decoration-danger-line is-hover:text-danger-hover underline"
								data-testid={`${scope}-errors-${e.field}`}
								onPress={() => focusField(e.field)}
							>
								{e.label}
							</Link>
						</li>
					))}
				</ul>
			</Banner>
		</div>
	);
}
