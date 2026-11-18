"use client";

import { parseDate } from "@internationalized/date";
import { type ReactNode, useState } from "react";
import type { DisclosureSendChannel } from "@/entities/disclosure-send";
import { DisclosureSendChannelLabels } from "@/entities/disclosure-send";
import { formatDate, formatDateTime, localDate } from "@/shared/lib/format";
import {
	fill,
	MESSAGE_PARTS,
	MESSAGE_VARIANTS,
	type MessageCode,
	msg,
} from "@/shared/lib/messages";
import { useSession } from "@/shared/lib/session";
import {
	Button,
	ConfirmDialog,
	DatePicker,
	type DateValue,
	Dialog,
	DialogBody,
	DialogFooter,
	type FieldErrorRef,
	FieldSpan,
	FormDialog,
	FormSection,
	type Key,
	ReasonDialog,
	Select,
	TextField,
	toast,
} from "@/shared/ui";
import { cancelRequest, markSent, resend } from "../model/actions";
import { useDisclosureData } from "../model/data";
import {
	activeLines,
	courtEmail,
	diffSincePdf,
	faxText,
	latestPdf,
	nameOf,
	resendSplit,
} from "../model/derive";

/** Renders `MESSAGE_PARTS[code]`: text parts (with `{vars}` filled) and a list at each `null`. */
export function MessageParts({
	code,
	values,
	lists,
}: {
	code: MessageCode;
	values?: Record<string, string | number>;
	lists: ReactNode[];
}) {
	const parts = MESSAGE_PARTS[code] ?? [];
	let n = 0;
	return (
		<div className="flex flex-col gap-2">
			{parts.map((p, i) => {
				// parts are static per code, so position is a stable key
				const key = `${code}-${i}`;
				if (p === null) return <div key={key}>{lists[n++] ?? null}</div>;
				return <p key={key}>{fill(p, values)}</p>;
			})}
		</div>
	);
}

export function BulletList({
	items,
	"data-testid": testId,
}: {
	items: string[];
	"data-testid"?: string;
}) {
	return (
		<ul className="list-disc pl-5" data-testid={testId}>
			{items.map((s) => (
				<li key={s}>{s}</li>
			))}
		</ul>
	);
}

/** `disclosure-w01|w02|w03`: warn and ask to continue. */
export function CheckDialog({
	slug,
	code,
	items,
	isOpen,
	onOpenChange,
	onConfirm,
}: {
	slug: string;
	code: "MSG_DISC_W01" | "MSG_DISC_W02" | "MSG_DISC_W03";
	items: string[];
	isOpen: boolean;
	onOpenChange: (open: boolean) => void;
	onConfirm: () => void;
}) {
	return (
		<ConfirmDialog
			confirmLabel="Continue"
			data-testid={`dlg-${slug}`}
			isOpen={isOpen}
			message={
				<MessageParts
					code={code}
					lists={[<BulletList items={items} key="l" />]}
				/>
			}
			onConfirm={onConfirm}
			onOpenChange={onOpenChange}
			title="Check before continuing"
		/>
	);
}

/** `disclosure-e05`: tickets that can no longer be sent on the request (BR-DISC-12). */
export function CannotSendDialog({
	blockers,
	isOpen,
	onOpenChange,
}: {
	blockers: { pot: string; reason: string }[];
	isOpen: boolean;
	onOpenChange: (open: boolean) => void;
}) {
	return (
		<Dialog
			data-testid="dlg-disclosure-e05"
			isOpen={isOpen}
			onOpenChange={onOpenChange}
			size="sm"
			slug="disclosure-e05"
			title="Cannot Send"
		>
			<DialogBody slug="disclosure-e05">
				<MessageParts
					code="MSG_DISC_E05"
					lists={[
						<BulletList
							items={blockers.map((b) => `${b.pot}: ${b.reason}`)}
							key="l"
						/>,
					]}
				/>
			</DialogBody>
			<DialogFooter>
				<Button
					data-testid="disclosure-e05-btn-close"
					onPress={() => onOpenChange(false)}
					variant="primary"
				>
					Close
				</Button>
			</DialogFooter>
		</Dialog>
	);
}

const CHANNELS = (["fax", "email"] as const).map((id) => ({
	id,
	label: DisclosureSendChannelLabels[id],
}));

function asDate(s: string): DateValue | null {
	try {
		return parseDate(s);
	} catch {
		return null;
	}
}

/** `disclosure-mark-sent` and `disclosure-resend`: date, channel and recipient of a send. */
export function SendDialog({
	mode,
	disclosureId,
	onClose,
	onDone,
}: {
	mode: "mark-sent" | "resend";
	disclosureId: string | null;
	onClose: () => void;
	onDone?: () => void;
}) {
	return disclosureId ? (
		<SendDialogInner
			disclosureId={disclosureId}
			key={disclosureId}
			mode={mode}
			onClose={onClose}
			onDone={onDone}
		/>
	) : null;
}

function SendDialogInner({
	mode,
	disclosureId,
	onClose,
	onDone,
}: {
	mode: "mark-sent" | "resend";
	disclosureId: string;
	onClose: () => void;
	onDone?: () => void;
}) {
	const slug = `disclosure-${mode}`;
	const session = useSession();
	const data = useDisclosureData();
	const d = data.disclosures.find((x) => x.id === disclosureId);
	const kase = data.cases.find((c) => c.id === d?.fkTicketFileNumberID);
	const court = data.courts.find((c) => c.id === kase?.fkCourtID);
	const requestFax = faxText(d?.FaxArea, d?.FaxNum);
	const [date, setDate] = useState<DateValue | null>(asDate(localDate()));
	const [channel, setChannel] = useState<DisclosureSendChannel>("fax");
	const [sentTo, setSentTo] = useState(requestFax);
	const [submitted, setSubmitted] = useState(false);
	if (!d) return null;

	const lines = activeLines(d.id, data.lines);
	const tickets = lines
		.map((l) => data.tickets.find((t) => t.id === l.fkTicketID))
		.filter((t): t is NonNullable<typeof t> => !!t);
	const first = tickets[0];
	const pdf = latestPdf(d.id, data.pdfs);
	const clientName = nameOf(data.clients.find((c) => c.id === d.fkClientID));
	const dateText = date ? date.toString() : "";
	const dateError = !dateText
		? "required"
		: dateText > localDate()
			? msg("MSG_DISC_E16")
			: undefined;
	const sentToError = sentTo.trim() ? undefined : "required";
	const errors: FieldErrorRef[] = [];
	if (submitted && dateError === "required")
		errors.push({ field: `input-${slug}-date`, label: "Date Sent" });
	if (submitted && sentToError)
		errors.push({ field: `input-${slug}-sent-to`, label: "Sent To" });

	const changeChannel = (key: Key | null) => {
		const next = (key ?? "fax") as DisclosureSendChannel;
		setChannel(next);
		setSentTo(
			next === "email" ? courtEmail(first?.TicketPart, court) : requestFax,
		);
	};

	const split = resendSplit({ d, lines: data.lines, tickets: data.tickets });
	const generatedBy = data.users.find((u) => u.id === pdf?.fkGeneratedByUserID);
	const changed =
		mode === "resend" &&
		!!pdf &&
		(pdf.fkCourtID !== kase?.fkCourtID ||
			diffSincePdf({
				disclosureId: d.id,
				tickets,
				kase,
				pdfs: data.pdfs,
				pdfTickets: data.pdfTickets,
			}).some((s) => s.endsWith(": Part")));
	const losingReady = !d.ynAdditional
		? tickets.filter((t) => t.DateDisclosureReady).map((t) => t.POT)
		: [];

	const submit = () => {
		setSubmitted(true);
		if (dateError || sentToError || !session) return;
		const input = {
			date: dateText,
			channel,
			sentTo: sentTo.trim(),
			userId: session.id,
		};
		if (mode === "mark-sent") {
			markSent(d, input);
			toast.success("Request marked as sent");
		} else {
			resend(d, input);
			toast.success("Request resent");
		}
		onDone?.();
		onClose();
	};

	return (
		<FormDialog
			errors={errors}
			isOpen
			onOpenChange={(o) => !o && onClose()}
			onSubmit={submit}
			size="md"
			slug={slug}
			submitLabel={mode === "mark-sent" ? "Mark as Sent" : "Resend"}
			title={
				mode === "mark-sent"
					? `Mark as Sent: ${clientName}`
					: `Resend: ${clientName}`
			}
		>
			<div className="text-body text-fg-2 mb-5 flex flex-col gap-3">
				{mode === "mark-sent" ? (
					<>
						<p>
							{msg("MSG_DISC_C04", {
								ngay: formatDate(dateText || localDate()),
								ngay_gio: formatDateTime(pdf?.DateGenerated),
								nguoi: generatedBy?.FullName ?? "",
							})}
						</p>
						{losingReady.length > 0 ? (
							<div>
								<p>These tickets will lose their Ready for Pickup date:</p>
								<BulletList items={losingReady} />
							</div>
						) : null}
					</>
				) : (
					<>
						<p>
							{fill(MESSAGE_PARTS.MSG_DISC_C07?.[0] ?? "", {
								ngay: formatDate(dateText || localDate()),
							})}
						</p>
						<BulletList
							data-testid="disclosure-resend-eligible"
							items={split.eligible.map((e) => e.ticket.POT)}
						/>
						{split.skipped.length > 0 ? (
							<>
								<p>{MESSAGE_PARTS.MSG_DISC_C07?.[2]}</p>
								<BulletList
									data-testid="disclosure-resend-skipped"
									items={split.skipped.map(
										(s) => `${s.ticket.POT}: No longer awaiting disclosure`,
									)}
								/>
							</>
						) : null}
						{changed ? (
							<p
								className="text-warning"
								data-testid="disclosure-resend-changed"
							>
								The court or Part has changed since the PDF was generated.
								Consider creating a new request.
							</p>
						) : null}
					</>
				)}
			</div>
			<FormSection>
				<FieldSpan span={2}>
					<DatePicker
						data-testid={`input-${slug}-date`}
						error={
							submitted && dateError
								? dateError === "required"
									? `${msg("MSG_GLOBAL_E13")} Date Sent`
									: dateError
								: undefined
						}
						isRequired
						label="Date Sent"
						onChange={setDate}
						value={date}
					/>
				</FieldSpan>
				<FieldSpan span={2}>
					<Select
						data-testid={`select-${slug}-channel`}
						label="Sent Via"
						onSelectionChange={changeChannel}
						options={CHANNELS}
						selectedKey={channel}
					/>
				</FieldSpan>
				<FieldSpan span={6}>
					<TextField
						data-testid={`input-${slug}-sent-to`}
						error={
							submitted && sentToError
								? `${msg("MSG_GLOBAL_E13")} Sent To`
								: undefined
						}
						isRequired
						label="Sent To"
						onChange={setSentTo}
						value={sentTo}
					/>
				</FieldSpan>
			</FormSection>
		</FormDialog>
	);
}

/** `disclosure-cancel-request`: cancel a whole unsent request with a reason (BR-DISC-21). */
export function CancelRequestDialog({
	disclosureId,
	onClose,
	onDone,
}: {
	disclosureId: string | null;
	onClose: () => void;
	onDone?: () => void;
}) {
	const session = useSession();
	const data = useDisclosureData();
	const d = data.disclosures.find((x) => x.id === disclosureId);
	const name = nameOf(data.clients.find((c) => c.id === d?.fkClientID));
	return (
		<ReasonDialog
			confirmLabel="Cancel Request"
			isOpen={!!d}
			message={MESSAGE_VARIANTS.MSG_DISC_C06?.[1]}
			onConfirm={(reason) => {
				if (!d || !session) return false;
				cancelRequest(d.id, reason, session.id);
				toast.success("Request cancelled");
				onDone?.();
				return undefined;
			}}
			onOpenChange={(o) => !o && onClose()}
			slug="disclosure-cancel-request"
			title={`Cancel Request: ${name}`}
			tone="danger"
		/>
	);
}
