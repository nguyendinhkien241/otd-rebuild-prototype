"use client";

import { parseDate, parseTime } from "@internationalized/date";
import { useRef } from "react";
import type {
	Case,
	CaseInput,
	CaseSubContractDirection,
} from "@/entities/case";
import {
	CaseFilingFormValues,
	CaseSubContractDirectionLabels,
	CaseSubContractDirectionValues,
} from "@/entities/case";
import { type TaxRate, useTaxRates } from "@/entities/tax-rate";
import { localDate } from "@/shared/lib/format";
import { msg } from "@/shared/lib/messages";
import { roundHalfEven } from "@/shared/lib/ticket-money";
import {
	ComboBox,
	type DateValue,
	type FieldErrorRef,
	FieldSpan,
	FormSection,
	Radio,
	RadioGroup,
	Select,
	type TimeValue,
} from "@/shared/ui";
import type { useCaseLookups } from "./case-lookups";

/** Everything a person can type into the Case forms (Create Case, Edit Case, tab Financial). */
export interface CaseDraft {
	clientId: string | null;
	officeId: string | null;
	dateOpened: DateValue | null;
	interviewerId: string | null;
	iconId: string | null;
	courtId: string | null;
	officerId: string | null;
	offenceDate: DateValue | null;
	accident: boolean;
	cvor: boolean;
	instructions: string;
	notes: string;
	facts: string;
	filingForm: string | null;
	dateFiled: DateValue | null;
	firstApp: DateValue | null;
	time: TimeValue | null;
	room: string;
	appearanceTypeId: string | null;
	toAttend: boolean;
	agentId: string | null;
	date11b: DateValue | null;
	interpreter: string | null;
	dateRetained: DateValue | null;
	proBono: boolean;
	disableCap: boolean;
	/** `Number.NaN` while empty (NumberField's empty value). */
	fee: number;
	subContract: CaseSubContractDirection;
	incomingFirmId: string | null;
}

export type CaseDraftSetter = <K extends keyof CaseDraft>(
	key: K,
	value: CaseDraft[K],
) => void;

export type CaseLookups = ReturnType<typeof useCaseLookups>;

export function emptyCaseDraft(): CaseDraft {
	return {
		clientId: null,
		officeId: null,
		dateOpened: null,
		interviewerId: null,
		iconId: null,
		courtId: null,
		officerId: null,
		offenceDate: null,
		accident: false,
		cvor: false,
		instructions: "",
		notes: "",
		facts: "",
		filingForm: null,
		dateFiled: null,
		firstApp: null,
		time: null,
		room: "",
		appearanceTypeId: null,
		toAttend: false,
		agentId: null,
		date11b: null,
		interpreter: null,
		dateRetained: null,
		proBono: false,
		disableCap: false,
		fee: Number.NaN,
		subContract: "none",
		incomingFirmId: null,
	};
}

const asDate = (s: string | undefined): DateValue | null => {
	if (!s) return null;
	try {
		return parseDate(s.slice(0, 10));
	} catch {
		return null;
	}
};

const asTime = (s: string | undefined): TimeValue | null => {
	if (!s) return null;
	try {
		return parseTime(s.length > 5 ? s.slice(0, 5) : s);
	} catch {
		return null;
	}
};

const dateText = (v: DateValue | null): string | undefined =>
	v ? v.toString() : undefined;

/** The draft of an existing Case (edit form). */
export function caseToDraft(c: Case): CaseDraft {
	return {
		clientId: c.fkClientID,
		officeId: null,
		dateOpened: asDate(c.DateOpened),
		interviewerId: c.fkInterviewerID ?? null,
		iconId: c.fkIconID ?? null,
		courtId: c.fkCourtID ?? null,
		officerId: c.fkOfficerID ?? null,
		offenceDate: asDate(c.TicketDate),
		accident: Boolean(c.ynAccident),
		cvor: Boolean(c.ynCVOR),
		instructions: c.SpecialInstructions ?? "",
		notes: c.Notes ?? "",
		facts: c.FactsOfCase ?? "",
		filingForm: c.FilingForm ?? null,
		dateFiled: asDate(c.DateFiled),
		firstApp: asDate(c["1stApp"]),
		time: asTime(c.Time),
		room: c.Rm ?? "",
		appearanceTypeId: c.fkTicketTypeID ?? null,
		toAttend: Boolean(c.ynToAttend),
		agentId: c.fkAgentAppearingID ?? null,
		date11b: asDate(c["11BDate"]),
		interpreter: c.Interpreteur ?? null,
		dateRetained: asDate(c.dtDateRetained),
		proBono: Boolean(c.ynProBono),
		disableCap: c.ynDisableCappedBilling,
		fee: c.Fee ?? Number.NaN,
		subContract: c.SubContractDirection,
		incomingFirmId: c.fkIncomingCompanyID ?? null,
	};
}

const blank = (s: string): string | undefined => (s.trim() ? s : undefined);

/** Case fields written by the forms, from a draft. `FeeTotal` comes from `computeFeeTotal`. */
export function draftToCaseFields(
	d: CaseDraft,
	feeTotal: number | undefined,
): Omit<
	CaseInput,
	| "FileNumber"
	| "fkClientID"
	| "Status"
	| "ynDeleted"
	| "FileNumberClosed"
	| "DateClosed"
> {
	const fee = Number.isNaN(d.fee) ? undefined : d.fee;
	return {
		DateOpened: dateText(d.dateOpened) ?? localDate(),
		fkInterviewerID: d.interviewerId ?? undefined,
		TicketDate: dateText(d.offenceDate),
		fkIconID: d.iconId ?? undefined,
		fkCourtID: d.courtId ?? undefined,
		fkOfficerID: d.officerId ?? undefined,
		ynAccident: d.accident,
		ynCVOR: d.cvor,
		FilingForm: (CaseFilingFormValues as readonly string[]).includes(
			d.filingForm ?? "",
		)
			? (d.filingForm as Case["FilingForm"])
			: undefined,
		DateFiled: dateText(d.dateFiled),
		"1stApp": dateText(d.firstApp),
		Time: d.time ? d.time.toString().slice(0, 5) : undefined,
		Rm: blank(d.room),
		fkTicketTypeID: d.appearanceTypeId ?? undefined,
		ynToAttend: d.toAttend,
		fkAgentAppearingID: d.agentId ?? undefined,
		"11BDate": dateText(d.date11b),
		Interpreteur: d.interpreter ?? undefined,
		SpecialInstructions: blank(d.instructions),
		Notes: blank(d.notes),
		FactsOfCase: blank(d.facts),
		dtDateRetained: dateText(d.dateRetained),
		ynProBono: d.proBono,
		Fee: fee,
		FeeTotal: fee === undefined ? undefined : feeTotal,
		ynDisableCappedBilling: d.disableCap,
		SubContractDirection: d.subContract,
		fkIncomingCompanyID:
			d.subContract === "incoming"
				? (d.incomingFirmId ?? undefined)
				: undefined,
	};
}

export interface FeeTotalResult {
	/** `FeeTotal`; empty when `Fee` is empty or no tax rate applies. */
	total: number | undefined;
	/** Tax rate in percent that was applied. */
	rate: number | undefined;
	/** `Fee` entered but no tax rate applies (MSG_GLOBAL_E16). */
	missingRate: boolean;
}

/** BR-CASE-44: `FeeTotal = roundHalfEven(Fee x (1 + TaxRate / 100))`. The rate is the latest default tax
 *  (not deleted, active, no system code) effective on or before the day the Case was opened. */
export function computeFeeTotal(
	fee: number,
	dateOpened: string | undefined,
	taxRates: TaxRate[],
): FeeTotalResult {
	if (Number.isNaN(fee))
		return { total: undefined, rate: undefined, missingRate: false };
	const day = dateOpened ?? localDate();
	const rate = taxRates
		.filter(
			(t) =>
				!t.ynDeleted && t.ynIsActive && !t.SystemCode && t.DateEffective <= day,
		)
		.sort((a, b) => b.DateEffective.localeCompare(a.DateEffective))[0];
	if (!rate) return { total: undefined, rate: undefined, missingRate: true };
	return {
		total: roundHalfEven(fee * (1 + rate.TaxRate / 100)),
		rate: rate.TaxRate,
		missingRate: false,
	};
}

/** `computeFeeTotal` for a draft, with the tax rates read from the catalog. */
export function useFeeTotal(draft: CaseDraft): FeeTotalResult {
	const taxRates = useTaxRates();
	return computeFeeTotal(draft.fee, dateText(draft.dateOpened), taxRates);
}

export interface CaseErrors {
	/** Required fields left empty: the summary (MSG_GLOBAL_E13) lists them. */
	missing: FieldErrorRef[];
	/** Wrong values, by field test id: the message shows under the field. */
	invalid: Record<string, string>;
}

export const NO_ERRORS: CaseErrors = { missing: [], invalid: {} };

/** Props for a field that may be marked: red box for a missing required field, a message for a wrong value. */
export function fieldError(
	errors: CaseErrors,
	testId: string,
): { isInvalid?: boolean; error?: string } {
	const message = errors.invalid[testId];
	if (message) return { isInvalid: true, error: message };
	if (errors.missing.some((m) => m.field === testId))
		return { isInvalid: true };
	return {};
}

/** Test id of a Case form field: `prefix` is "case-create" (dialog) or "case" (edit page and tab Financial). */
export const fieldId = (
	prefix: string,
	kind: "input" | "select",
	slug: string,
): string => `${kind}-${prefix}-${slug}`;

/** Checks of Save in Create Case and Edit Case: required fields (MSG_GLOBAL_E13), dates (MSG_CASE_E10),
 *  negative money (MSG_CASE_E11), Fee without a tax rate (MSG_GLOBAL_E16). */
export function validateCase(
	draft: CaseDraft,
	options: {
		prefix: string;
		requireClientAndOffice: boolean;
		taxRates: TaxRate[];
	},
): CaseErrors {
	const { prefix } = options;
	const missing: FieldErrorRef[] = [];
	const invalid: Record<string, string> = {};
	if (options.requireClientAndOffice) {
		if (!draft.clientId)
			missing.push({
				field: fieldId(prefix, "input", "client"),
				label: "Client",
			});
		if (!draft.officeId)
			missing.push({
				field: fieldId(prefix, "select", "office"),
				label: "Office",
			});
	}
	if (!draft.dateOpened)
		missing.push({
			field: fieldId(prefix, "input", "date-opened"),
			label: "Date Opened",
		});
	if (draft.subContract === "incoming" && !draft.incomingFirmId)
		missing.push({
			field: fieldId(prefix, "select", "incoming-firm"),
			label: "Incoming Firm",
		});

	const today = localDate();
	const offence = dateText(draft.offenceDate);
	if (offence && offence > today)
		invalid[fieldId(prefix, "input", "offence-date")] = msg("MSG_CASE_E10");
	const first = dateText(draft.firstApp);
	if (offence && first && first < offence)
		invalid[fieldId(prefix, "input", "1st-appearance-date")] =
			msg("MSG_CASE_E10");
	const feeId = fieldId(prefix, "input", "fee");
	if (!Number.isNaN(draft.fee)) {
		if (draft.fee < 0) invalid[feeId] = msg("MSG_CASE_E11");
		else if (
			computeFeeTotal(draft.fee, dateText(draft.dateOpened), options.taxRates)
				.missingRate
		)
			invalid[feeId] = msg("MSG_GLOBAL_E16");
	}
	return { missing, invalid };
}

interface FieldProps {
	prefix: string;
	draft: CaseDraft;
	set: CaseDraftSetter;
	lookups: CaseLookups;
	errors: CaseErrors;
	span: 2 | 3 | 4 | 6;
}

/** "ICON": choosing one narrows the Court list. */
export function CaseIconField({
	prefix,
	draft,
	set,
	lookups,
	errors,
	span,
}: FieldProps) {
	const id = fieldId(prefix, "select", "icon");
	return (
		<FieldSpan span={span}>
			<Select
				data-testid={id}
				label="ICON"
				onChange={(k) => {
					const icon = k === null ? null : String(k);
					set("iconId", icon);
					if (
						icon &&
						draft.courtId &&
						lookups.courtIcon(draft.courtId) !== icon
					)
						set("courtId", null);
				}}
				options={lookups.iconOptions}
				value={draft.iconId}
				{...fieldError(errors, id)}
			/>
		</FieldSpan>
	);
}

/** "Court": choosing one fills "ICON" and "Filing Form" (BR-CASE-30 style defaults). */
export function CaseCourtField({
	prefix,
	draft,
	set,
	lookups,
	errors,
	span,
}: FieldProps) {
	const id = fieldId(prefix, "input", "court");
	return (
		<FieldSpan span={span}>
			<ComboBox
				data-testid={id}
				label="Court"
				onSelectionChange={(k) => {
					const court = k === null ? null : String(k);
					set("courtId", court);
					if (!court) return;
					const icon = lookups.courtIcon(court);
					if (icon) set("iconId", icon);
					const form = lookups.courtDefaultFilingForm(court);
					if (form) set("filingForm", form);
				}}
				options={lookups.courtsOfIcon(draft.iconId)}
				placeholder="Select"
				selectedKey={draft.courtId}
				{...fieldError(errors, id)}
			/>
		</FieldSpan>
	);
}

/** "Charging Officer": pick one, or type a badge number that is not in the list (BR-CASE-33). A text left in
 *  the box on blur is handed to `onCustomOfficer`. */
export function CaseOfficerField({
	prefix,
	draft,
	set,
	lookups,
	errors,
	span,
	onCustomOfficer,
}: FieldProps & { onCustomOfficer: (text: string) => void }) {
	const id = fieldId(prefix, "input", "officer");
	const typed = useRef("");
	return (
		<FieldSpan span={span}>
			<ComboBox
				allowsCustomValue
				data-testid={id}
				label="Charging Officer"
				onBlur={() => {
					const text = typed.current.trim();
					if (draft.officerId === null && text) {
						typed.current = "";
						onCustomOfficer(text);
					}
				}}
				onInputChange={(v) => {
					typed.current = v;
				}}
				onSelectionChange={(k) =>
					set("officerId", k === null ? null : String(k))
				}
				options={lookups.officerOptions}
				placeholder="Name or badge number"
				selectedKey={draft.officerId}
				{...fieldError(errors, id)}
			/>
		</FieldSpan>
	);
}

/** Group "Sub contract": None / Incoming / Outgoing; "Incoming Firm" shows only for Incoming and starts as the
 *  client's own company (BR-CASE-46). */
export function CaseSubContractSection({
	prefix,
	draft,
	set,
	lookups,
	errors,
}: Omit<FieldProps, "span">) {
	const firmId = fieldId(prefix, "select", "incoming-firm");
	const groupId = `input-${prefix}-sub-contract`;
	return (
		<FormSection title="Sub contract">
			<FieldSpan span={6}>
				<RadioGroup
					data-testid={groupId}
					isRequired
					label="Sub Contract"
					onChange={(v) => {
						const next = v as CaseSubContractDirection;
						set("subContract", next);
						if (next === "incoming" && !draft.incomingFirmId) {
							const company = lookups.clientById(draft.clientId)?.fkCompanyID;
							if (company) set("incomingFirmId", company);
						}
					}}
					value={draft.subContract}
				>
					{CaseSubContractDirectionValues.map((v) => (
						<Radio data-testid={`${groupId}-${v}`} key={v} value={v}>
							{CaseSubContractDirectionLabels[v]}
						</Radio>
					))}
				</RadioGroup>
			</FieldSpan>
			{draft.subContract === "incoming" ? (
				<FieldSpan span={6}>
					<Select
						data-testid={firmId}
						isRequired
						label="Incoming Firm"
						onChange={(k) =>
							set("incomingFirmId", k === null ? null : String(k))
						}
						options={lookups.firmOptions}
						value={draft.incomingFirmId}
						{...fieldError(errors, firmId)}
					/>
				</FieldSpan>
			) : null}
		</FormSection>
	);
}
