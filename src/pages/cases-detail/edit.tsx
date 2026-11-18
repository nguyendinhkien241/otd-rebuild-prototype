"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { logAudit } from "@/entities/audit-entry";
import { type Case, updateCase } from "@/entities/case";
import { useTaxRates } from "@/entities/tax-rate";
import {
	CaseCourtField,
	type CaseDraft,
	type CaseErrors,
	CaseIconField,
	CaseOfficerField,
	caseToDraft,
	clientName,
	computeFeeTotal,
	draftToCaseFields,
	fieldError,
	fieldId,
	NO_ERRORS,
	useAddOfficer,
	useCaseLookups,
	useCaseMoneyMap,
	useCaseTickets,
	validateCase,
} from "@/features/cases-core";
import { formatMoney } from "@/shared/lib/format";
import { useSession } from "@/shared/lib/session";
import { useDialogParam } from "@/shared/lib/use-dialog-param";
import { useEditParam } from "@/shared/lib/use-edit-param";
import {
	Badge,
	Checkbox,
	DatePicker,
	ErrorSummary,
	FieldSpan,
	FormFooter,
	FormSection,
	Mono,
	PageBody,
	PageHeader,
	ReadOnlyField,
	RequiredNote,
	Select,
	Tab,
	TabList,
	TabPanel,
	Tabs,
	TextField,
	TimeField,
	toast,
} from "@/shared/ui";
import { CasesFinancial } from "@/widgets/cases-financial";
import { CasesHistoryDialog } from "@/widgets/cases-history";
import { CasesTicketDialog } from "@/widgets/cases-ticket";
import { CaseTicketsTable } from "./tickets-table";

const P = "case";
const FILING_FORMS = [
	{ id: "nia", label: "NIA" },
	{ id: "form-3", label: "Form 3" },
	{ id: "form-4", label: "Form 4" },
];
const FINANCIAL_FIELDS = [
	fieldId(P, "input", "fee"),
	fieldId(P, "select", "incoming-firm"),
];

/** `/cases/[id]?edit=1` (SCR-CASE-01 with the tab of SCR-CASE-14): edit the Case, Save in the footer. */
export function CasesDetailEdit({
	kase,
	onSaved,
}: {
	kase: Case;
	/** Called after Save; `askLetter` when "1st Appearance Date" went from empty to a date (MSG_CASE_C04). */
	onSaved: (result: { askLetter: boolean }) => void;
}) {
	const router = useRouter();
	const pathname = usePathname() ?? "/";
	const params = useSearchParams();
	const session = useSession();
	const taxRates = useTaxRates();
	const { stopEdit } = useEditParam();
	const ticketDialog = useDialogParam("cases-ticket", {
		clear: ["ticket", "office"],
	});

	const [draft, setDraft] = useState<CaseDraft>(() => caseToDraft(kase));
	const [errors, setErrors] = useState<CaseErrors>(NO_ERRORS);
	const set = <K extends keyof CaseDraft>(key: K, value: CaseDraft[K]) =>
		setDraft((d) => ({ ...d, [key]: value }));
	const lookups = useCaseLookups({
		client: draft.clientId,
		icon: draft.iconId,
		court: draft.courtId,
		officer: draft.officerId,
		interviewer: draft.interviewerId,
		appearanceType: draft.appearanceTypeId,
		agent: draft.agentId,
		interpreter: draft.interpreter,
	});
	const addOfficer = useAddOfficer((id) => set("officerId", id));
	const tickets = useCaseTickets(kase.id);
	const money = useCaseMoneyMap().get(kase.id);
	const client = lookups.clientById(kase.fkClientID);
	const fee = computeFeeTotal(
		draft.fee,
		draft.dateOpened?.toString(),
		taxRates,
	);

	const tab = params?.get("tab") === "financial" ? "financial" : "details";
	const setTab = (next: string) => {
		const q = new URLSearchParams(params?.toString() ?? "");
		if (next === "financial") q.set("tab", "financial");
		else q.delete("tab");
		router.replace(`${pathname}?${q.toString()}`, { scroll: false });
	};

	const common = { prefix: P, draft, set, lookups, errors };

	const submit = () => {
		const result = validateCase(draft, {
			prefix: P,
			requireClientAndOffice: false,
			taxRates,
		});
		setErrors(result);
		const firstField =
			result.missing[0]?.field ?? Object.keys(result.invalid)[0];
		if (firstField) {
			if (FINANCIAL_FIELDS.includes(firstField) && tab !== "financial")
				setTab("financial");
			else if (!FINANCIAL_FIELDS.includes(firstField) && tab !== "details")
				setTab("details");
			return;
		}
		const patch = draftToCaseFields(draft, fee.total);
		const before = kase as unknown as Record<string, unknown>;
		const userId = session?.id ?? "";
		for (const [field, value] of Object.entries(patch)) {
			const old = before[field];
			if ((old ?? "") === (value ?? "")) continue;
			logAudit({
				entity: "Case",
				recordId: kase.id,
				action: "Updated",
				field,
				oldValue: old as string | number | boolean | undefined,
				newValue: value as string | number | boolean | undefined,
				userId,
			});
		}
		updateCase(kase.id, patch);
		toast.success("Case saved");
		onSaved({
			askLetter: !kase["1stApp"] && Boolean(patch["1stApp"]),
		});
	};

	const isOpen = kase.Status === "Open";
	const ro = (slug: string) => fieldId(P, "input", slug);
	const authorized = client?.CVORNumber;

	return (
		<PageBody data-testid="page-cases-detail">
			<PageHeader
				breadcrumbs={[
					{ label: "Cases", href: "/cases" },
					{ label: String(kase.FileNumber) },
				]}
				status={<Badge tone={isOpen ? "open" : "closed"}>{kase.Status}</Badge>}
				title={
					<>
						Edit <Mono>{kase.FileNumber}</Mono>
						<span className="text-fg-2 ml-3 font-normal">
							{clientName(client)}
						</span>
					</>
				}
			/>
			<form
				noValidate
				onSubmit={(e) => {
					e.preventDefault();
					submit();
				}}
			>
				<div className="max-w-5xl">
					{errors.missing.length ? (
						<div className="mb-5">
							<ErrorSummary errors={errors.missing} scope="cases-detail" />
						</div>
					) : null}
					<RequiredNote />
					<Tabs
						data-testid="cases-detail-form-tabs"
						onSelectionChange={(k) => setTab(String(k))}
						selectedKey={tab}
					>
						<TabList aria-label="Case form sections">
							<Tab data-testid="cases-detail-tab-details" id="details">
								Details
							</Tab>
							<Tab data-testid="cases-detail-tab-financial" id="financial">
								Financial
							</Tab>
						</TabList>
						<TabPanel className="pt-6" id="details">
							<FormSection title="Case">
								<FieldSpan span={2}>
									<div data-testid={ro("file-number")}>
										<ReadOnlyField label="File #" mono>
											{kase.FileNumber}
										</ReadOnlyField>
									</div>
								</FieldSpan>
								<FieldSpan span={2}>
									<div data-testid={ro("status")}>
										<ReadOnlyField label="Status">{kase.Status}</ReadOnlyField>
									</div>
								</FieldSpan>
								{kase.FileNumberClosed === undefined ? null : (
									<FieldSpan span={2}>
										<div data-testid={ro("closed-file-number")}>
											<ReadOnlyField label="Closed File #" mono>
												{kase.FileNumberClosed}
											</ReadOnlyField>
										</div>
									</FieldSpan>
								)}
								<FieldSpan span={3}>
									<DatePicker
										data-testid={fieldId(P, "input", "date-opened")}
										isRequired
										label="Date Opened"
										onChange={(v) => set("dateOpened", v)}
										value={draft.dateOpened}
										{...fieldError(errors, fieldId(P, "input", "date-opened"))}
									/>
								</FieldSpan>
								<FieldSpan span={3}>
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

							{authorized ? (
								<FormSection title="Authorized Person">
									<FieldSpan span={3}>
										<div data-testid={ro("authorized-person")}>
											<ReadOnlyField label="Authorized Person">
												{authorized}
											</ReadOnlyField>
										</div>
									</FieldSpan>
									<FieldSpan span={3}>
										<div data-testid={ro("authorized-relationship")}>
											<ReadOnlyField label="Relationship">
												{client?.AuthorizedRelationship}
											</ReadOnlyField>
										</div>
									</FieldSpan>
									<FieldSpan span={3}>
										<div data-testid={ro("authorized-phone")}>
											<ReadOnlyField label="Authorized Phone">
												{client?.AuthorizedPhone}
											</ReadOnlyField>
										</div>
									</FieldSpan>
									<FieldSpan span={3}>
										<div data-testid={ro("authorized-email")}>
											<ReadOnlyField label="Authorized Email">
												{client?.AuthorizedEmail}
											</ReadOnlyField>
										</div>
									</FieldSpan>
								</FormSection>
							) : null}

							<FormSection title="Court and offence">
								<FieldSpan span={2}>
									<DatePicker
										data-testid={fieldId(P, "input", "offence-date")}
										label="Offence Date"
										onChange={(v) => set("offenceDate", v)}
										value={draft.offenceDate}
										{...fieldError(errors, fieldId(P, "input", "offence-date"))}
									/>
								</FieldSpan>
								<CaseIconField {...common} span={2} />
								<CaseCourtField {...common} span={2} />
								<CaseOfficerField
									{...common}
									onCustomOfficer={addOfficer.request}
									span={3}
								/>
								<FieldSpan span={3}>
									<div className="flex gap-8 pt-6">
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
								<FieldSpan span={3}>
									<TextField
										data-testid={fieldId(P, "input", "instructions")}
										label="Client's Instructions"
										multiline
										onChange={(v) => set("instructions", v)}
										value={draft.instructions}
									/>
								</FieldSpan>
								<FieldSpan span={3}>
									<TextField
										data-testid={fieldId(P, "input", "notes")}
										label="Case Notes"
										multiline
										onChange={(v) => set("notes", v)}
										value={draft.notes}
									/>
								</FieldSpan>
								<FieldSpan span={6}>
									<TextField
										data-testid={fieldId(P, "input", "facts")}
										label="Facts of the Case"
										multiline
										onChange={(v) => set("facts", v)}
										value={draft.facts}
									/>
								</FieldSpan>
							</FormSection>

							<FormSection title="Court date">
								<FieldSpan span={2}>
									<Select
										data-testid={fieldId(P, "select", "filing-form")}
										label="Filing Form"
										onChange={(k) =>
											set("filingForm", k === null ? null : String(k))
										}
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
								<FieldSpan span={2}>
									<Select
										data-testid={fieldId(P, "select", "appearance-type")}
										label="Appearance Type"
										onChange={(k) =>
											set("appearanceTypeId", k === null ? null : String(k))
										}
										options={lookups.appearanceTypeOptions}
										value={draft.appearanceTypeId}
									/>
								</FieldSpan>
								<FieldSpan span={2}>
									<div className="pt-6">
										<Checkbox
											data-testid={fieldId(P, "input", "to-attend")}
											isSelected={draft.toAttend}
											onChange={(v) => set("toAttend", v)}
										>
											Client to Attend?
										</Checkbox>
									</div>
								</FieldSpan>
								<FieldSpan span={2}>
									<Select
										data-testid={fieldId(P, "select", "handling-agent")}
										label="Handling Agent"
										onChange={(k) =>
											set("agentId", k === null ? null : String(k))
										}
										options={lookups.agentOptions}
										value={draft.agentId}
									/>
								</FieldSpan>
								<FieldSpan span={2}>
									<DatePicker
										data-testid={fieldId(P, "input", "11b-date")}
										label="Date 11(b) Filed"
										onChange={(v) => set("date11b", v)}
										value={draft.date11b}
									/>
								</FieldSpan>
								<FieldSpan span={2}>
									<Select
										data-testid={fieldId(P, "select", "interpreter")}
										label="Interpreter"
										onChange={(k) =>
											set("interpreter", k === null ? null : String(k))
										}
										options={lookups.interpreterOptions}
										value={draft.interpreter}
									/>
								</FieldSpan>
							</FormSection>

							<FormSection title="Retainer and balances">
								<FieldSpan span={2}>
									<DatePicker
										data-testid={fieldId(P, "input", "date-retained")}
										label="Date Retained"
										onChange={(v) => set("dateRetained", v)}
										value={draft.dateRetained}
									/>
								</FieldSpan>
								<FieldSpan span={2}>
									<div data-testid={ro("total-fee")}>
										<ReadOnlyField label="Total Fee">
											{fee.total === undefined ? "" : formatMoney(fee.total)}
										</ReadOnlyField>
									</div>
								</FieldSpan>
								<FieldSpan span={2}>
									<div data-testid={ro("amount-in-trust")}>
										<ReadOnlyField label="Amount in Trust">
											{formatMoney(money?.inTrust ?? 0)}
										</ReadOnlyField>
									</div>
								</FieldSpan>
								<FieldSpan span={6}>
									<div data-testid={ro("balance-owing")}>
										<ReadOnlyField label="Balance Owing">
											<span className="flex items-center gap-3">
												<span className="tabular-nums">
													{formatMoney(money?.owing ?? 0)}
												</span>
												{money?.beforeCap ? (
													<Badge tone="warning">Not yet capped</Badge>
												) : null}
											</span>
										</ReadOnlyField>
									</div>
								</FieldSpan>
							</FormSection>

							<FormSection title="Tickets">
								<FieldSpan span={6}>
									<CaseTicketsTable
										caseId={kase.id}
										data-testid="tbl-cases-detail-edit-tickets"
										onOpen={(t) => ticketDialog.openWith({ ticket: t.id })}
										tickets={tickets}
									/>
								</FieldSpan>
							</FormSection>
						</TabPanel>
						<TabPanel className="pt-6" id="financial">
							<CasesFinancial
								draft={draft}
								errors={errors}
								kase={kase}
								mode="edit"
								reminder={params?.get("reminder") === "cap"}
								set={set}
							/>
						</TabPanel>
					</Tabs>
				</div>
				<FormFooter onCancel={stopEdit} scope="cases-detail" />
			</form>
			{addOfficer.dialogs}
			<CasesTicketDialog caseRow={kase} />
			<CasesHistoryDialog caseRow={kase} />
		</PageBody>
	);
}
