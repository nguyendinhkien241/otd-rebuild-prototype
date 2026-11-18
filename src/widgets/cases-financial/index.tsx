"use client";

import { useRouter } from "next/navigation";
import type { Case } from "@/entities/case";
import { CaseSubContractDirectionLabels } from "@/entities/case";
import { useTaxRates } from "@/entities/tax-rate";
import type { Ticket } from "@/entities/ticket";
import {
	type CaseDraft,
	type CaseDraftSetter,
	type CaseErrors,
	CaseSubContractSection,
	caseSubContractingHref,
	computeFeeTotal,
	fieldError,
	fieldId,
	NO_ERRORS,
	useCaseLookups,
	useCaseMoneyMap,
	useCaseTickets,
	useFeeTotal,
} from "@/features/cases-core";
import { formatMoney, formatYesNo } from "@/shared/lib/format";
import { msg } from "@/shared/lib/messages";
import { roundHalfEven } from "@/shared/lib/ticket-money";
import {
	Banner,
	Button,
	CAD,
	Checkbox,
	type Column,
	DataField,
	DataTable,
	FieldSpan,
	FormSection,
	MoneyCell,
	Mono,
	NumberField,
	ReadOnlyField,
} from "@/shared/ui";

const P = "case";

export interface CasesFinancialProps {
	mode: "view" | "edit";
	kase: Case;
	/** Edit mode: the form's draft and its setter (the page saves it with the rest of the Case). */
	draft?: CaseDraft;
	set?: CaseDraftSetter;
	errors?: CaseErrors;
	/** Edit mode: show the "adjust the CAP" reminder (`?reminder=cap`). */
	reminder?: boolean;
}

function SubContractingButton({ caseId }: { caseId: string }) {
	const router = useRouter();
	return (
		<Button
			data-testid="cases-financial-btn-sub-contracting"
			onPress={() => router.push(caseSubContractingHref(caseId))}
			variant="secondary"
		>
			Sub Contracting
		</Button>
	);
}

function OutgoingTable({ tickets }: { tickets: Ticket[] }) {
	const lookups = useCaseLookups();
	const outgoing = tickets.filter((t) => t.fkAgentID);
	const columns: Column<Ticket>[] = [
		{
			id: "pot",
			name: "POT #",
			width: 160,
			isRowHeader: true,
			render: (t) => <Mono>{t.POT}</Mono>,
		},
		{
			id: "agent",
			name: "Agent",
			render: (t) => lookups.firmName(t.fkAgentID),
		},
		{
			id: "referral-fee",
			name: "Referral Fee",
			width: 140,
			align: "right",
			render: (t) => <MoneyCell value={t.ReferralAmountToPay} />,
		},
	];
	return (
		<DataTable
			aria-label="Outgoing sub-contract"
			columns={columns}
			data-testid="tbl-cases-financial-outgoing"
			getRowId={(t) => t.id}
			rowDataAttrs={(t) => ({ "data-row": "ticket", "data-pot": t.POT })}
			rows={outgoing}
		/>
	);
}

function FinancialView({ kase }: { kase: Case }) {
	const taxRates = useTaxRates();
	const money = useCaseMoneyMap().get(kase.id);
	const tickets = useCaseTickets(kase.id);
	const lookups = useCaseLookups({ incomingFirm: kase.fkIncomingCompanyID });
	const rate = computeFeeTotal(
		kase.Fee ?? Number.NaN,
		kase.DateOpened,
		taxRates,
	).rate;
	const tax =
		kase.Fee !== undefined && kase.FeeTotal !== undefined
			? roundHalfEven(kase.FeeTotal - kase.Fee)
			: undefined;
	const capUsed = money?.capUsed ?? 0;
	return (
		<div className="flex flex-col gap-8">
			<section>
				<h3 className="text-body text-fg mb-4 font-semibold">Fee</h3>
				<dl className="grid grid-cols-3 gap-x-6 gap-y-4">
					<DataField label="Pro Bono">{formatYesNo(kase.ynProBono)}</DataField>
					<DataField label="Fee">{formatMoney(kase.Fee)}</DataField>
					<DataField label="Fee Tax">
						{tax === undefined
							? ""
							: `${formatMoney(tax)}${rate === undefined ? "" : ` (${rate}%)`}`}
					</DataField>
					<DataField label="Total">{formatMoney(kase.FeeTotal)}</DataField>
					<DataField label="Disable Capped Billing">
						{formatYesNo(kase.ynDisableCappedBilling)}
					</DataField>
					<DataField label="CAP Used">
						{kase.FeeTotal === undefined
							? formatMoney(capUsed)
							: `${formatMoney(capUsed)} of ${formatMoney(kase.FeeTotal)}`}
					</DataField>
				</dl>
			</section>
			<section>
				<div className="mb-4 flex items-center justify-between">
					<h3 className="text-body text-fg font-semibold">Sub contract</h3>
					<SubContractingButton caseId={kase.id} />
				</div>
				<dl className="grid grid-cols-3 gap-x-6 gap-y-4">
					<DataField label="Sub Contract">
						{CaseSubContractDirectionLabels[kase.SubContractDirection]}
					</DataField>
					{kase.SubContractDirection === "incoming" ? (
						<DataField label="Incoming Firm">
							{lookups.firmName(kase.fkIncomingCompanyID)}
						</DataField>
					) : null}
				</dl>
				{kase.SubContractDirection === "outgoing" ? (
					<div className="mt-4">
						<OutgoingTable tickets={tickets} />
					</div>
				) : null}
			</section>
		</div>
	);
}

function FinancialEdit({
	kase,
	draft,
	set,
	errors,
	reminder,
}: {
	kase: Case;
	draft: CaseDraft;
	set: CaseDraftSetter;
	errors: CaseErrors;
	reminder?: boolean;
}) {
	const money = useCaseMoneyMap().get(kase.id);
	const tickets = useCaseTickets(kase.id);
	const lookups = useCaseLookups({
		client: draft.clientId,
		incomingFirm: draft.incomingFirmId,
	});
	const fee = useFeeTotal(draft);
	const tax =
		fee.total === undefined || Number.isNaN(draft.fee)
			? undefined
			: roundHalfEven(fee.total - draft.fee);
	const capUsed = money?.capUsed ?? 0;
	const feeId = fieldId(P, "input", "fee");
	return (
		<div className="flex flex-col gap-5">
			{reminder ? (
				<Banner data-testid="banner-cases-financial-cap" tone="warning">
					{msg("MSG_CASE_W08")}
				</Banner>
			) : null}
			<div>
				<FormSection title="Fee">
					<FieldSpan span={2}>
						<div className="pt-6">
							<Checkbox
								data-testid={fieldId(P, "input", "pro-bono")}
								isSelected={draft.proBono}
								onChange={(v) => set("proBono", v)}
							>
								Pro Bono
							</Checkbox>
						</div>
					</FieldSpan>
					<FieldSpan span={2}>
						<NumberField
							data-testid={feeId}
							formatOptions={CAD}
							label="Fee"
							onChange={(v) => set("fee", v)}
							value={draft.fee}
							{...fieldError(errors, feeId)}
						/>
					</FieldSpan>
					<FieldSpan span={2}>
						<div data-testid={fieldId(P, "input", "fee-tax")}>
							<ReadOnlyField label="Fee Tax">
								{tax === undefined
									? ""
									: `${formatMoney(tax)}${fee.rate === undefined ? "" : ` (${fee.rate}%)`}`}
							</ReadOnlyField>
						</div>
					</FieldSpan>
					<FieldSpan span={2}>
						<div data-testid={fieldId(P, "input", "fee-total")}>
							<ReadOnlyField label="Total">
								{fee.total === undefined ? "" : formatMoney(fee.total)}
							</ReadOnlyField>
						</div>
					</FieldSpan>
					<FieldSpan span={2}>
						<div className="pt-6">
							<Checkbox
								data-testid={fieldId(P, "input", "disable-capped-billing")}
								isSelected={draft.disableCap}
								onChange={(v) => set("disableCap", v)}
							>
								Disable Capped Billing
							</Checkbox>
						</div>
					</FieldSpan>
					<FieldSpan span={2}>
						<div data-testid={fieldId(P, "input", "cap-used")}>
							<ReadOnlyField label="CAP Used">
								{fee.total === undefined
									? formatMoney(capUsed)
									: `${formatMoney(capUsed)} of ${formatMoney(fee.total)}`}
							</ReadOnlyField>
						</div>
					</FieldSpan>
				</FormSection>
				<CaseSubContractSection
					draft={draft}
					errors={errors}
					lookups={lookups}
					prefix={P}
					set={set}
				/>
			</div>
			<div className="flex items-start justify-between gap-6">
				<SubContractingButton caseId={kase.id} />
			</div>
			{draft.subContract === "outgoing" ? (
				<OutgoingTable tickets={tickets} />
			) : null}
		</div>
	);
}

/** Tab "Financial" of Case Details (SCR-CASE-14): fee, CAP and sub-contract of the Case, read only on the overview and
 *  editable in the Case edit form (the page saves it with the rest). Root is `page-cases-financial` in both modes. */
export function CasesFinancial({
	mode,
	kase,
	draft,
	set,
	errors = NO_ERRORS,
	reminder,
}: CasesFinancialProps) {
	return (
		<div data-testid="page-cases-financial">
			{mode === "edit" && draft && set ? (
				<FinancialEdit
					draft={draft}
					errors={errors}
					kase={kase}
					reminder={reminder}
					set={set}
				/>
			) : (
				<FinancialView kase={kase} />
			)}
		</div>
	);
}
