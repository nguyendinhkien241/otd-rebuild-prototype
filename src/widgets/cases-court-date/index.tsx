"use client";

import { parseTime } from "@internationalized/date";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { logAudit } from "@/entities/audit-entry";
import { useAutoBillings } from "@/entities/auto-billing";
import { useAutoBillingActions } from "@/entities/auto-billing-action";
import { useBillableItems } from "@/entities/billable-item";
import { type Case, updateCase } from "@/entities/case";
import { createCourtHistory } from "@/entities/court-history";
import { allInvoices, createInvoice } from "@/entities/invoice";
import { issueNumber } from "@/entities/number-sequence";
import { useProgramSettings } from "@/entities/program-settings";
import { useRateTypes } from "@/entities/rate-type";
import { createSnapShot, useSnapShots } from "@/entities/snap-shot";
import { useTaxRates } from "@/entities/tax-rate";
import type { Ticket } from "@/entities/ticket";
import {
	allTicketBillables,
	createTicketBillable,
	updateTicketBillable,
} from "@/entities/ticket-billable";
import { useTicketTypes } from "@/entities/ticket-type";
import {
	type CaseErrors,
	caseLettersHref,
	fieldError,
	NO_ERRORS,
	type Prompt,
	useCaseLookups,
	useCaseTickets,
	usePromptQueue,
} from "@/features/cases-core";
import { formatMoney, localDate } from "@/shared/lib/format";
import { MESSAGE_PARTS, msg } from "@/shared/lib/messages";
import { useSession } from "@/shared/lib/session";
import {
	caseIssuedTotal,
	planAppearanceFee,
	planInvoiceIssue,
} from "@/shared/lib/ticket-money";
import { useDialogParam } from "@/shared/lib/use-dialog-param";
import {
	Banner,
	Checkbox,
	DatePicker,
	type DateValue,
	FieldSpan,
	FormDialog,
	FormSection,
	focusField,
	Select,
	TextField,
	TimeField,
	type TimeValue,
	toast,
} from "@/shared/ui";

const SLUG = "cases-court-date";

const LETTER_BY_TYPE = {
	er: "NIA Filed No Resolution",
	"f-a": "FA Adjourned",
	"s-d": "Set Date to Trial",
} as const;

/** MSG_CASE_W01 to W03 under the date field: a date before today, on a Sunday, on a Saturday (still saved). */
function dateWarning(d: DateValue | null): string | null {
	if (!d) return null;
	const day = d.toString();
	const dow = new Date(`${day}T12:00:00`).getDay();
	const out: string[] = [];
	if (day < localDate()) out.push(msg("MSG_CASE_W01"));
	if (dow === 0) out.push(msg("MSG_CASE_W02"));
	if (dow === 6) out.push(msg("MSG_CASE_W03"));
	return out.length ? out.join(" ") : null;
}

function CourtDateForm({
	caseRow,
	ask,
	onClose,
}: {
	caseRow: Case;
	ask: (p: Prompt[]) => void;
	onClose: () => void;
}) {
	const router = useRouter();
	const session = useSession();
	const userId = session?.id ?? "";
	const tickets = useCaseTickets(caseRow.id);
	const types = useTicketTypes();
	const snapshots = useSnapShots();
	const items = useBillableItems();
	const taxRates = useTaxRates();
	const [settings] = useProgramSettings();
	const rateTypes = useRateTypes();
	const actions = useAutoBillingActions();
	const autoBillings = useAutoBillings();
	const lookups = useCaseLookups({ appearanceType: caseRow.fkTicketTypeID });

	const [date, setDate] = useState<DateValue | null>(null);
	const [time, setTime] = useState<TimeValue | null>(
		caseRow.Time ? parseTime(caseRow.Time.slice(0, 5)) : null,
	);
	const [room, setRoom] = useState(caseRow.Rm ?? "");
	const [typeId, setTypeId] = useState<string | null>(
		caseRow.fkTicketTypeID ?? null,
	);
	const [attend, setAttend] = useState(Boolean(caseRow.ynToAttend));
	const [notes, setNotes] = useState("");
	const [errors, setErrors] = useState<CaseErrors>(NO_ERRORS);
	const warning = dateWarning(date);

	const dateId = "input-court-date-date";
	const roomId = "input-court-date-room";

	// what "Bill" would add (fee per ticket), so the owing figure does not jump unexplained
	const billDetail = () => {
		const prev = types.find((t) => t.id === caseRow.fkTicketTypeID);
		const preview = tickets
			.filter((t) => !t.Disposition)
			.flatMap((t) => {
				const r = planAppearanceFee({
					items,
					taxRates,
					defaultTaxRateId: settings?.fkTaxRateID,
					rateTypes,
					now: new Date(),
					ticket: t,
					ticketType: prev,
					actions,
					autoBillings,
					userId,
				});
				return r.draft ? [{ pot: t.POT, amount: r.draft.SubTotal }] : [];
			});
		if (preview.length === 0) return "";
		const total = preview.reduce((s, p) => s + p.amount, 0);
		return ` ${formatMoney(total)} (incl. tax) will be billed: ${preview.map((p) => `${p.pot} ${formatMoney(p.amount)}`).join(", ")}.`;
	};

	const billAppearance = (prevType: { SystemCode?: string } | undefined) => {
		const eligible = tickets.filter((t) => !t.Disposition);
		let billed = 0;
		for (const t of eligible) {
			const r = planAppearanceFee({
				items,
				taxRates,
				defaultTaxRateId: settings?.fkTaxRateID,
				rateTypes,
				now: new Date(),
				ticket: t,
				ticketType: prevType,
				actions,
				autoBillings,
				userId,
			});
			if (r.reason === "invalid-tax") {
				toast.error(msg("MSG_GLOBAL_E16"));
				continue;
			}
			if (r.reason === "no-config") {
				toast.info("No appearance fee is set up for this appearance type.");
				continue;
			}
			if (!r.draft) continue;
			const line = createTicketBillable({
				...r.draft,
				fkInvoiceID: undefined,
				ynDeleted: false,
				ynDeletedWithTicket: false,
			} as never);
			const ids = tickets.map((x) => x.id);
			const plan = planInvoiceIssue({
				ticket: t,
				fees: [line],
				costs: [],
				capCase: caseRow,
				issuedTotal: caseIssuedTotal(ids, allTicketBillables(), allInvoices()),
				taxRates,
				nextInvoiceNumber: () => issueNumber("invoice"),
				userId,
				now: new Date(),
			});
			if (plan.error) {
				// the line stays uninvoiced; the court date is already saved (BR-BIL-13)
				toast.error(msg(plan.error));
				continue;
			}
			const snap = createSnapShot(plan.snapshot);
			const inv = createInvoice({ ...plan.invoice, fkSnapshotID: snap.id });
			for (const { id, ...cap } of plan.feeUpdates)
				updateTicketBillable(id, { ...cap, fkInvoiceID: inv.id });
			billed += 1;
		}
		if (billed > 0) toast.success("Appearance fee billed");
	};

	const submit = () => {
		const missing = [];
		const invalid: Record<string, string> = {};
		if (!date) missing.push({ field: dateId, label: "New Court Date" });
		if (!room.trim()) {
			missing.push({ field: roomId, label: "Court Room" });
			if (date) invalid[roomId] = msg("MSG_CASE_E05");
		}
		if (date && caseRow.TicketDate && date.toString() < caseRow.TicketDate)
			invalid[dateId] = msg("MSG_CASE_E10");
		const result = { missing, invalid };
		setErrors(result);
		const firstInvalid = Object.keys(invalid)[0];
		if (missing.length > 0 || firstInvalid) {
			if (missing.length === 0 && firstInvalid) focusField(firstInvalid);
			return;
		}
		if (!date) return;

		const prevDate = caseRow["1stApp"];
		const prevType = types.find((t) => t.id === caseRow.fkTicketTypeID);
		if (prevDate)
			createCourtHistory({
				fkTicketFileNumberID: caseRow.id,
				CourtDate: prevDate,
				Time: caseRow.Time,
				Room: caseRow.Rm,
				Type: caseRow.fkTicketTypeID,
				ynClientAttend: caseRow.ynToAttend,
				fkAgentAppearingID: caseRow.fkAgentAppearingID,
				NOTES: notes.trim() || undefined,
			});
		const patch = {
			"1stApp": date.toString(),
			Time: time ? time.toString().slice(0, 5) : undefined,
			Rm: room.trim(),
			fkTicketTypeID: typeId ?? undefined,
			ynToAttend: attend,
		};
		updateCase(caseRow.id, patch);
		logAudit({
			entity: "Case",
			recordId: caseRow.id,
			action: "Updated",
			field: "1stApp",
			oldValue: prevDate,
			newValue: patch["1stApp"],
			userId,
		});
		toast.success("Court date saved");
		onClose();

		const prompts: Prompt[] = [];
		if (tickets.some((t: Ticket) => !t.Disposition)) {
			const parts = MESSAGE_PARTS.MSG_CASE_C02 ?? [];
			prompts.push({
				id: "cases-court-date-bill",
				title: "Bill Appearance",
				message:
					[parts[0], prevType?.Description, parts[2]]
						.filter(Boolean)
						.join(" ") + billDetail(),
				confirmLabel: "Bill",
				onConfirm: () => billAppearance(prevType),
			});
		}
		if (prevDate) {
			const letter =
				(prevType?.SystemCode && LETTER_BY_TYPE[prevType.SystemCode]) ||
				"Trial Adjourned";
			const parts = MESSAGE_PARTS.MSG_CASE_C11 ?? [];
			const first = tickets[0]?.id;
			prompts.push({
				id: "cases-court-date-letter",
				title: "Open Letter",
				message: [parts[0], letter, parts[2]].join(" "),
				confirmLabel: "Open letter",
				onConfirm: () =>
					router.push(
						`${caseLettersHref(caseRow.id, letter)}${first ? `&ticket=${first}` : ""}`,
					),
			});
		} else {
			prompts.push({
				id: "cases-court-date-trial-notice",
				title: "Trial Notice",
				message: msg("MSG_CASE_C04"),
				confirmLabel: "Open letter",
				onConfirm: () =>
					router.push(caseLettersHref(caseRow.id, "Trial Notice")),
			});
		}
		ask(prompts);
		// one warning toast instead of two stacked ones
		const ids = new Set(tickets.map((t) => t.id));
		const hasInterpreter = snapshots.some(
			(s) =>
				!s.ynDeleted &&
				s.ReportCode === "interpreter-request" &&
				s.fkTicketID &&
				ids.has(s.fkTicketID),
		);
		toast.warning(
			[msg("MSG_CASE_W09"), hasInterpreter ? msg("MSG_CASE_W10") : ""]
				.filter(Boolean)
				.join(" "),
		);
	};

	return (
		<FormDialog
			errors={errors.missing}
			isOpen
			onOpenChange={(open) => {
				if (!open) onClose();
			}}
			onSubmit={submit}
			size="md"
			slug={SLUG}
			submitLabel="Save"
			title={`New Court Date · Case ${caseRow.FileNumber}`}
		>
			<FormSection>
				{warning ? (
					<div className="col-span-6">
						<Banner
							data-testid="banner-cases-court-date-warning"
							tone="warning"
						>
							{warning}
						</Banner>
					</div>
				) : null}
				<FieldSpan span={3}>
					<DatePicker
						data-testid={dateId}
						isRequired
						label="New Court Date"
						onChange={setDate}
						value={date}
						{...fieldError(errors, dateId)}
					/>
				</FieldSpan>
				<FieldSpan span={3}>
					<TimeField
						data-testid="input-court-date-time"
						label="Time"
						onChange={setTime}
						value={time}
					/>
				</FieldSpan>
				<FieldSpan span={2}>
					<TextField
						data-testid={roomId}
						isRequired
						label="Court Room"
						onChange={setRoom}
						value={room}
						{...fieldError(errors, roomId)}
					/>
				</FieldSpan>
				<FieldSpan span={2}>
					<Select
						data-testid="select-court-date-type"
						label="Appearance Type"
						onChange={(k) => setTypeId(k === null ? null : String(k))}
						options={lookups.appearanceTypeOptions}
						value={typeId}
					/>
				</FieldSpan>
				<FieldSpan span={2}>
					<div className="pt-6">
						<Checkbox
							data-testid="input-court-date-attend"
							isSelected={attend}
							onChange={setAttend}
						>
							Client to Attend?
						</Checkbox>
					</div>
				</FieldSpan>
				<FieldSpan span={6}>
					<TextField
						data-testid="input-court-date-notes"
						label="Notes About Previous Court Date"
						multiline
						onChange={setNotes}
						value={notes}
					/>
				</FieldSpan>
			</FormSection>
		</FormDialog>
	);
}

/** New Court Date (SCR-CASE-03): moves the old date into Court History, saves the new one, then asks the follow-ups
 *  one after another: bill the appearance (a widget because it writes billing lines, P19), suggest the letter
 *  for the old appearance type, or the Trial Notice when this is the first court date. */
export function CasesCourtDateDialog({ caseRow }: { caseRow: Case }) {
	const dialog = useDialogParam(SLUG);
	const queue = usePromptQueue();
	return (
		<>
			{dialog.isOpen ? (
				<CourtDateForm
					ask={queue.ask}
					caseRow={caseRow}
					onClose={dialog.close}
				/>
			) : null}
			{queue.node}
		</>
	);
}
