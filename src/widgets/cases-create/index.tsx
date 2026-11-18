"use client";

import { parseDate } from "@internationalized/date";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { logAudit } from "@/entities/audit-entry";
import { createCase } from "@/entities/case";
import { issueNumber } from "@/entities/number-sequence";
import { useTaxRates } from "@/entities/tax-rate";
import { useUsers } from "@/entities/user";
import {
	CaseCourtField,
	type CaseDraft,
	type CaseErrors,
	CaseIconField,
	CaseOfficerField,
	CaseSubContractSection,
	computeFeeTotal,
	draftToCaseFields,
	emptyCaseDraft,
	fieldError,
	fieldId,
	NO_ERRORS,
	useAddOfficer,
	useCaseLookups,
	validateCase,
} from "@/features/cases-core";
import { formatMoney, localDate } from "@/shared/lib/format";
import { msg } from "@/shared/lib/messages";
import { useSession } from "@/shared/lib/session";
import { useDialogParam } from "@/shared/lib/use-dialog-param";
import {
	CAD,
	Checkbox,
	ComboBox,
	DatePicker,
	FieldSpan,
	FormDialog,
	FormSection,
	focusField,
	NumberField,
	ReadOnlyField,
	Select,
	TextField,
	TimeField,
	toast,
} from "@/shared/ui";

const SLUG = "cases-create";
const P = "case-create";

const FILING_FORMS = [
	{ id: "nia", label: "NIA" },
	{ id: "form-3", label: "Form 3" },
	{ id: "form-4", label: "Form 4" },
];

function CreateForm() {
	const router = useRouter();
	const params = useSearchParams();
	const session = useSession();
	const users = useUsers();
	const taxRates = useTaxRates();
	const dialog = useDialogParam(SLUG, { clear: ["client", "returnTo"] });
	const returnTo = params?.get("returnTo") ?? null;
	const clientParam = params?.get("client") ?? null;

	const [draft, setDraft] = useState<CaseDraft>(() => ({
		...emptyCaseDraft(),
		clientId: clientParam,
		officeId: users.find((u) => u.id === session?.id)?.fkOfficeID ?? null,
		dateOpened: parseDate(localDate()),
		interviewerId: session?.id ?? null,
	}));
	const [errors, setErrors] = useState<CaseErrors>(NO_ERRORS);
	const lookups = useCaseLookups({
		client: draft.clientId,
		court: draft.courtId,
		officer: draft.officerId,
	});
	const set = <K extends keyof CaseDraft>(key: K, value: CaseDraft[K]) =>
		setDraft((d) => ({ ...d, [key]: value }));
	const addOfficer = useAddOfficer((id) => set("officerId", id));

	const fee = computeFeeTotal(
		draft.fee,
		draft.dateOpened?.toString(),
		taxRates,
	);
	const common = { prefix: P, draft, set, lookups, errors };

	const close = () => {
		if (returnTo) router.push(returnTo);
		else dialog.close();
	};

	const submit = () => {
		const result = validateCase(draft, {
			prefix: P,
			requireClientAndOffice: true,
			taxRates,
		});
		setErrors(result);
		const firstInvalid = Object.keys(result.invalid)[0];
		if (result.missing.length > 0 || firstInvalid) {
			// the error summary takes focus for missing fields; a wrong value has no summary, so go to the field
			if (result.missing.length === 0 && firstInvalid) focusField(firstInvalid);
			return;
		}
		const fileNumber = issueNumber("file-number");
		if (fileNumber === undefined) {
			toast.error(msg("MSG_GLOBAL_E15"));
			return;
		}
		const row = createCase({
			...draftToCaseFields(draft, fee.total),
			FileNumber: fileNumber,
			fkClientID: draft.clientId ?? "",
			Status: "Open",
			ynDeleted: false,
		});
		logAudit({
			entity: "Case",
			recordId: row.id,
			action: "Created",
			userId: session?.id ?? "",
		});
		toast.success("Case created");
		router.push(
			`/cases/${row.id}?dialog=cases-ticket&ticket=new&office=${draft.officeId ?? ""}`,
		);
	};

	return (
		<>
			<FormDialog
				errors={errors.missing}
				isOpen
				onOpenChange={(open) => {
					if (!open) {
						setErrors(NO_ERRORS);
						close();
					}
				}}
				onSubmit={submit}
				size="lg"
				slug={SLUG}
				submitLabel="Save and Add First Ticket"
				title="Create Case"
			>
				<FormSection title="Case">
					<FieldSpan span={2}>
						<ReadOnlyField label="File #">Assigned on save</ReadOnlyField>
					</FieldSpan>
					<FieldSpan span={4}>
						<ComboBox
							data-testid={fieldId(P, "input", "client")}
							isRequired
							label="Client"
							onSelectionChange={(k) =>
								set("clientId", k === null ? null : String(k))
							}
							options={lookups.clientOptions}
							placeholder="Type a client name"
							selectedKey={draft.clientId}
							{...fieldError(errors, fieldId(P, "input", "client"))}
						/>
					</FieldSpan>
					<FieldSpan span={2}>
						<Select
							data-testid={fieldId(P, "select", "office")}
							isRequired
							label="Office"
							onChange={(k) => set("officeId", k === null ? null : String(k))}
							options={lookups.officeOptions}
							value={draft.officeId}
							{...fieldError(errors, fieldId(P, "select", "office"))}
						/>
					</FieldSpan>
					<FieldSpan span={2}>
						<DatePicker
							data-testid={fieldId(P, "input", "date-opened")}
							isRequired
							label="Date Opened"
							onChange={(v) => set("dateOpened", v)}
							value={draft.dateOpened}
							{...fieldError(errors, fieldId(P, "input", "date-opened"))}
						/>
					</FieldSpan>
					<FieldSpan span={2}>
						<Select
							data-testid={fieldId(P, "select", "interviewer")}
							label="Interviewer"
							onChange={(k) =>
								set("interviewerId", k === null ? null : String(k))
							}
							options={lookups.userOptions}
							value={draft.interviewerId}
						/>
					</FieldSpan>
				</FormSection>

				<FormSection title="Court and offence">
					<CaseIconField {...common} span={2} />
					<CaseCourtField {...common} span={4} />
					<CaseOfficerField
						{...common}
						onCustomOfficer={addOfficer.request}
						span={3}
					/>
					<FieldSpan span={3}>
						<DatePicker
							data-testid={fieldId(P, "input", "offence-date")}
							label="Offence Date"
							onChange={(v) => set("offenceDate", v)}
							value={draft.offenceDate}
							{...fieldError(errors, fieldId(P, "input", "offence-date"))}
						/>
					</FieldSpan>
					<FieldSpan span={6}>
						<div className="flex gap-8">
							<Checkbox
								data-testid={fieldId(P, "input", "accident")}
								isSelected={draft.accident}
								onChange={(v) => set("accident", v)}
							>
								Accident
							</Checkbox>
							<Checkbox
								data-testid={fieldId(P, "input", "cvor")}
								isSelected={draft.cvor}
								onChange={(v) => set("cvor", v)}
							>
								CVOR
							</Checkbox>
						</div>
					</FieldSpan>
				</FormSection>

				<FormSection title="Instructions and notes">
					<FieldSpan span={3}>
						<TextField
							data-testid={fieldId(P, "input", "instructions")}
							label="Client's Instructions"
							multiline
							onChange={(v) => set("instructions", v)}
							rows={4}
							value={draft.instructions}
						/>
					</FieldSpan>
					<FieldSpan span={3}>
						<TextField
							data-testid={fieldId(P, "input", "notes")}
							label="Case Notes"
							multiline
							onChange={(v) => set("notes", v)}
							rows={4}
							value={draft.notes}
						/>
					</FieldSpan>
				</FormSection>

				<FormSection title="Court date">
					<FieldSpan span={2}>
						<Select
							data-testid={fieldId(P, "select", "filing-form")}
							label="Filing Form"
							onChange={(k) => set("filingForm", k === null ? null : String(k))}
							options={FILING_FORMS}
							value={draft.filingForm}
						/>
					</FieldSpan>
					<FieldSpan span={2}>
						<DatePicker
							data-testid={fieldId(P, "input", "date-filed")}
							label="Date Filed"
							onChange={(v) => set("dateFiled", v)}
							value={draft.dateFiled}
						/>
					</FieldSpan>
					<FieldSpan span={2}>
						<DatePicker
							data-testid={fieldId(P, "input", "1st-appearance-date")}
							label="1st Appearance Date"
							onChange={(v) => set("firstApp", v)}
							value={draft.firstApp}
							{...fieldError(
								errors,
								fieldId(P, "input", "1st-appearance-date"),
							)}
						/>
					</FieldSpan>
					<FieldSpan span={2}>
						<TimeField
							data-testid={fieldId(P, "input", "time")}
							label="Time"
							onChange={(v) => set("time", v)}
							value={draft.time}
						/>
					</FieldSpan>
					<FieldSpan span={2}>
						<TextField
							data-testid={fieldId(P, "input", "court-room")}
							label="Court Room"
							onChange={(v) => set("room", v)}
							value={draft.room}
						/>
					</FieldSpan>
				</FormSection>

				<FormSection title="Fee">
					<FieldSpan span={2}>
						<DatePicker
							data-testid={fieldId(P, "input", "date-retained")}
							label="Date Retained"
							onChange={(v) => set("dateRetained", v)}
							value={draft.dateRetained}
						/>
					</FieldSpan>
					<FieldSpan span={4}>
						<div className="flex gap-8 pt-6">
							<Checkbox
								data-testid={fieldId(P, "input", "pro-bono")}
								isSelected={draft.proBono}
								onChange={(v) => set("proBono", v)}
							>
								Pro Bono
							</Checkbox>
							<Checkbox
								data-testid={fieldId(P, "input", "disable-capped-billing")}
								isSelected={draft.disableCap}
								onChange={(v) => set("disableCap", v)}
							>
								Disable Capped Billing
							</Checkbox>
						</div>
					</FieldSpan>
					<FieldSpan span={3}>
						<NumberField
							data-testid={fieldId(P, "input", "fee")}
							formatOptions={CAD}
							label="Fee"
							onChange={(v) => set("fee", v)}
							value={draft.fee}
							{...fieldError(errors, fieldId(P, "input", "fee"))}
						/>
					</FieldSpan>
					<FieldSpan span={3}>
						<div data-testid={fieldId(P, "input", "total")}>
							<ReadOnlyField label="Total">
								{fee.total === undefined ? "" : formatMoney(fee.total)}
							</ReadOnlyField>
						</div>
					</FieldSpan>
				</FormSection>

				<CaseSubContractSection {...common} />
			</FormDialog>
			{addOfficer.dialogs}
		</>
	);
}

/** Create Case (SCR-CASE-11), opened by `?dialog=cases-create` (`&client=<id>` fills the client, `&returnTo=<href>`
 *  is where Cancel goes back to). Save issues the File # and opens the first ticket of the new Case. */
export function CasesCreateDialog() {
	const dialog = useDialogParam(SLUG, { clear: ["client", "returnTo"] });
	// the form mounts on open, so every opening starts from fresh defaults
	return dialog.isOpen ? <CreateForm /> : null;
}
