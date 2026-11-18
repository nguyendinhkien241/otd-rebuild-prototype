"use client";

import { parseDate } from "@internationalized/date";
import { useState } from "react";
import { localDate } from "@/shared/lib/format";
import { fill, MESSAGE_VARIANTS, msg } from "@/shared/lib/messages";
import { useSession } from "@/shared/lib/session";
import {
	Button,
	Checkbox,
	CheckboxGroup,
	ConfirmDialog,
	DatePicker,
	type DateValue,
	FieldSpan,
	FormDialog,
	FormSection,
	ReasonDialog,
	toast,
} from "@/shared/ui";
import { cancelFromRequest, setDates } from "../model/actions";
import { useDisclosureData } from "../model/data";
import {
	type DateField,
	type DisclosureDates,
	dateProblems,
	datesOf,
	nameOf,
	relatedTargets,
	resolveTarget,
	type TicketTarget,
} from "../model/derive";
import { MessageParts } from "./state-dialogs";

export type TicketActionKind =
	| "ready"
	| "received"
	| "reviewed"
	| "edit-date"
	| "cancel-ticket";

export interface TicketAction {
	kind: TicketActionKind;
	target: TicketTarget;
}

const asDate = (s: string | undefined): DateValue | null => {
	if (!s) return null;
	try {
		return parseDate(s.slice(0, 10));
	} catch {
		return null;
	}
};
const text = (v: DateValue | null): string | undefined =>
	v ? v.toString() : undefined;

const DATE_DIALOGS = {
	ready: {
		slug: "disclosure-mark-ready",
		title: "Mark as Ready for Pickup",
		label: "Ready for Pickup",
		done: "Marked as ready for pickup",
		related: "MSG_DISC_C02",
	},
	received: {
		slug: "disclosure-mark-received",
		title: "Mark as Received",
		label: "Date Received",
		done: "Marked as received",
		related: "MSG_DISC_C03",
	},
	reviewed: {
		slug: "disclosure-mark-reviewed",
		title: "Mark as Reviewed",
		label: "Date Reviewed",
		done: "Marked as reviewed",
		related: undefined,
	},
} as const;

interface Related {
	kind: "ready" | "received";
	date: string;
	items: { ticketId: string; lineId?: string; pot: string }[];
}

/** Every dialog opened from a ticket's disclosure dates: mark ready, received, reviewed, edit or clear dates,
 *  cancel from the request, and the follow-up "Related Tickets". Controlled by `action` (state of the caller). */
export function TicketActionDialogs({
	action,
	onClose,
}: {
	action: TicketAction | null;
	onClose: () => void;
}) {
	const [related, setRelated] = useState<Related | null>(null);
	if (related)
		return (
			<RelatedDialog
				onClose={() => {
					setRelated(null);
					onClose();
				}}
				related={related}
			/>
		);
	if (!action) return null;
	const key = `${action.kind}-${action.target.ticketId}-${action.target.lineId ?? ""}`;
	if (action.kind === "edit-date")
		return (
			<EditDatesDialog key={key} onClose={onClose} target={action.target} />
		);
	if (action.kind === "cancel-ticket")
		return (
			<CancelTicketDialog key={key} onClose={onClose} target={action.target} />
		);
	return (
		<MarkDateDialog
			key={key}
			kind={action.kind}
			onClose={onClose}
			onRelated={setRelated}
			target={action.target}
		/>
	);
}

function MarkDateDialog({
	kind,
	target,
	onClose,
	onRelated,
}: {
	kind: "ready" | "received" | "reviewed";
	target: TicketTarget;
	onClose: () => void;
	onRelated: (r: Related) => void;
}) {
	const cfg = DATE_DIALOGS[kind];
	const data = useDisclosureData();
	const r = resolveTarget(target, data);
	const [date, setDate] = useState<DateValue | null>(asDate(localDate()));
	const [submitted, setSubmitted] = useState(false);
	if (!r) return null;
	const current = datesOf(r);
	const value = text(date);
	const problem = value
		? dateProblems({ ...current, [kind]: value }, localDate()).has(kind)
		: false;
	const guard = !current.requested
		? msg("MSG_DISC_E14")
		: kind === "ready" && current.received
			? msg("MSG_DISC_E07")
			: kind === "reviewed" && !current.received
				? msg("MSG_DISC_E17")
				: undefined;
	const required = submitted && !value;

	const submit = () => {
		setSubmitted(true);
		if (guard) {
			toast.error(guard);
			return;
		}
		if (!value || problem) return;
		setDates(target, { [kind]: value });
		toast.success(cfg.done);
		if (kind !== "reviewed") {
			const items = relatedTargets(target, data);
			if (items.length > 0) {
				onRelated({ kind, date: value, items });
				return;
			}
		}
		onClose();
	};

	return (
		<FormDialog
			errors={
				required ? [{ field: `input-${cfg.slug}-date`, label: cfg.label }] : []
			}
			isOpen
			onOpenChange={(o) => !o && onClose()}
			onSubmit={submit}
			size="md"
			slug={cfg.slug}
			title={`${cfg.title}: ${r.ticket.POT}`}
		>
			{kind === "received" ? (
				<p className="text-body text-fg-2 mb-5">{msg("MSG_DISC_C01")}</p>
			) : null}
			<FormSection>
				<FieldSpan span={3}>
					<DatePicker
						data-testid={`input-${cfg.slug}-date`}
						error={
							problem
								? msg("MSG_DISC_E08")
								: required
									? `${msg("MSG_GLOBAL_E13")} ${cfg.label}`
									: undefined
						}
						isRequired
						label={cfg.label}
						onChange={setDate}
						value={date}
					/>
				</FieldSpan>
			</FormSection>
		</FormDialog>
	);
}

function RelatedDialog({
	related,
	onClose,
}: {
	related: Related;
	onClose: () => void;
}) {
	const [chosen, setChosen] = useState<string[]>(
		related.items.map((i) => i.ticketId),
	);
	const code = related.kind === "ready" ? "MSG_DISC_C02" : "MSG_DISC_C03";
	const apply = () => {
		for (const i of related.items) {
			if (!chosen.includes(i.ticketId)) continue;
			setDates(
				{ ticketId: i.ticketId, lineId: i.lineId },
				{ [related.kind]: related.date },
			);
		}
		toast.success("Dates updated");
		onClose();
	};
	return (
		<FormDialog
			isOpen
			onOpenChange={(o) => !o && onClose()}
			onSubmit={apply}
			requiredNote={false}
			size="md"
			slug="disclosure-related"
			submitLabel="Apply"
			title={`Related Tickets: ${related.items.map((i) => i.pot).join(", ")}`}
		>
			<MessageParts
				code={code}
				lists={[
					<CheckboxGroup
						data-testid="input-disclosure-related-tickets"
						key="tickets"
						label="Tickets"
						onChange={setChosen}
						value={chosen}
					>
						{related.items.map((i) => (
							<Checkbox
								data-testid={`input-disclosure-related-tickets-${i.ticketId}`}
								key={i.ticketId}
								value={i.ticketId}
							>
								{i.pot}
							</Checkbox>
						))}
					</CheckboxGroup>,
				]}
			/>
		</FormDialog>
	);
}

const EDIT_FIELDS: { key: DateField; label: string; testid: string }[] = [
	{ key: "requested", label: "Date of Request", testid: "requested" },
	{ key: "ready", label: "Ready for Pickup", testid: "ready" },
	{ key: "received", label: "Date Received", testid: "received" },
	{ key: "reviewed", label: "Date Reviewed", testid: "reviewed" },
];
const CLEAR_VARIANT: Partial<Record<DateField, number>> = {
	ready: 0,
	received: 1,
	reviewed: 2,
};

function EditDatesDialog({
	target,
	onClose,
}: {
	target: TicketTarget;
	onClose: () => void;
}) {
	const data = useDisclosureData();
	const r = resolveTarget(target, data);
	const stored: DisclosureDates = r ? datesOf(r) : {};
	const [values, setValues] = useState<Record<DateField, DateValue | null>>({
		requested: asDate(stored.requested),
		ready: asDate(stored.ready),
		received: asDate(stored.received),
		reviewed: asDate(stored.reviewed),
	});
	const [submitted, setSubmitted] = useState(false);
	const [clearing, setClearing] = useState<DateField | null>(null);
	if (!r) return null;
	const fields = r.additional
		? EDIT_FIELDS.filter((f) => f.key !== "ready")
		: EDIT_FIELDS;
	const current: DisclosureDates = {
		requested: text(values.requested),
		ready: r.additional ? undefined : text(values.ready),
		received: text(values.received),
		reviewed: text(values.reviewed),
	};
	const bad = dateProblems(current, localDate());
	const missingRequest = submitted && !current.requested;

	const submit = () => {
		setSubmitted(true);
		if (!current.requested || bad.size > 0) return;
		const patch: DisclosureDates = {};
		for (const f of fields) {
			if (current[f.key] !== stored[f.key]) patch[f.key] = current[f.key];
		}
		setDates(target, patch);
		toast.success("Dates updated");
		onClose();
	};

	const confirmClear = () => {
		if (!clearing) return;
		if (clearing === "received" && (stored.reviewed || current.reviewed)) {
			toast.error(msg("MSG_DISC_E08"));
			return;
		}
		setDates(target, { [clearing]: undefined });
		setValues((v) => ({ ...v, [clearing]: null }));
		toast.success("Date cleared");
	};

	return (
		<>
			<FormDialog
				errors={
					missingRequest
						? [
								{
									field: "input-disclosure-edit-date-requested",
									label: "Date of Request",
								},
							]
						: []
				}
				isOpen
				onOpenChange={(o) => !o && onClose()}
				onSubmit={submit}
				size="md"
				slug="disclosure-edit-date"
				title={`Edit / Clear Date: ${r.ticket.POT}`}
			>
				<FormSection>
					{fields.map((f) => (
						<FieldSpan key={f.key} span={6}>
							<div className="flex items-end gap-3">
								<div className="min-w-0 flex-1">
									<DatePicker
										data-testid={`input-disclosure-edit-date-${f.testid}`}
										error={
											bad.has(f.key)
												? msg("MSG_DISC_E08")
												: f.key === "requested" && missingRequest
													? `${msg("MSG_GLOBAL_E13")} ${f.label}`
													: undefined
										}
										label={f.label}
										onChange={(v) => setValues((s) => ({ ...s, [f.key]: v }))}
										value={values[f.key]}
									/>
								</div>
								{f.key !== "requested" && stored[f.key] ? (
									<Button
										data-testid={`disclosure-edit-date-btn-clear-${f.testid}`}
										onPress={() => setClearing(f.key)}
										variant="ghost"
									>
										Clear
									</Button>
								) : null}
							</div>
						</FieldSpan>
					))}
				</FormSection>
			</FormDialog>
			<ConfirmDialog
				confirmLabel="Clear"
				data-testid="dlg-disclosure-clear-date"
				isOpen={clearing !== null}
				message={fill(
					MESSAGE_VARIANTS.MSG_DISC_C05?.[
						CLEAR_VARIANT[clearing ?? "ready"] ?? 0
					] ?? "",
					{ POT: r.ticket.POT },
				)}
				onConfirm={confirmClear}
				onOpenChange={(o) => !o && setClearing(null)}
				title={`Clear Date: ${r.ticket.POT}`}
				tone="danger"
			/>
		</>
	);
}

function CancelTicketDialog({
	target,
	onClose,
}: {
	target: TicketTarget;
	onClose: () => void;
}) {
	const session = useSession();
	const data = useDisclosureData();
	const r = resolveTarget(target, data);
	if (!r) return null;
	const client = nameOf(data.clients.find((c) => c.id === r.ticket.fkClientID));
	return (
		<ReasonDialog
			confirmLabel="Cancel Ticket"
			isOpen
			message={MESSAGE_VARIANTS.MSG_DISC_C06?.[0]}
			onConfirm={(reason) => {
				if (datesOf(r).received) {
					toast.error(msg("MSG_DISC_E09"));
					return false;
				}
				if (!session) return false;
				cancelFromRequest(target, reason, session.id);
				toast.success("Ticket removed from request");
				return undefined;
			}}
			onOpenChange={(o) => !o && onClose()}
			slug="disclosure-cancel-ticket"
			title={`Cancel from Request: ${r.ticket.POT} (${client})`}
			tone="danger"
		/>
	);
}
