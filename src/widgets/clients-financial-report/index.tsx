"use client";

import { useState } from "react";
import { logAudit } from "@/entities/audit-entry";
import type { Client } from "@/entities/client";
import {
	createFinancialReport,
	type FinancialReport,
	updateFinancialReport,
	useFinancialReports,
} from "@/entities/financial-report";
import { clientFullName } from "@/features/clients-core";
import { formatDate, formatMoney, localDate } from "@/shared/lib/format";
import { useSession } from "@/shared/lib/session";
import { useDialogParam } from "@/shared/lib/use-dialog-param";
import {
	Button,
	CAD,
	Checkbox,
	FieldSpan,
	FormDialog,
	FormSection,
	NumberField,
	ReadOnlyField,
	TextField,
	toast,
} from "@/shared/ui";

type MoneyKey =
	| "NetMonthlyIncome"
	| "SpousesIncome"
	| "RentMortgage"
	| "SupportPayments"
	| "CarPayment"
	| "CreditCards"
	| "Loans"
	| "Other"
	| "VehicleValue";
type CountKey = "Age" | "NumDependantsChildren";
type TextKey =
	| "MaritalStatus"
	| "Ages"
	| "EmploymentType"
	| "OccupationAndPosition"
	| "Source"
	| "SpousesOccupation"
	| "InsuranceHistory"
	| "ReasonVehicleDriven"
	| "OtherInformation";
type FlagKey =
	| "StatusSold"
	| "StatusInsured"
	| "StatusParked"
	| "ClientAwareInsuranceCancelled";

type Form = Partial<
	Record<MoneyKey | CountKey, number> &
		Record<TextKey, string> &
		Record<FlagKey, boolean>
>;

const n = (v: number | undefined) => v ?? 0;

function Money({
	label,
	testId,
	value,
	onChange,
}: {
	label: string;
	testId: string;
	value: number | undefined;
	onChange: (v: number | undefined) => void;
}) {
	return (
		<NumberField
			data-testid={testId}
			formatOptions={CAD}
			label={label}
			minValue={0}
			onChange={(x) => onChange(Number.isNaN(x) ? undefined : x)}
			value={value ?? Number.NaN}
		/>
	);
}

function Count({
	label,
	testId,
	value,
	onChange,
}: {
	label: string;
	testId: string;
	value: number | undefined;
	onChange: (v: number | undefined) => void;
}) {
	return (
		<NumberField
			data-testid={testId}
			label={label}
			minValue={0}
			onChange={(x) => onChange(Number.isNaN(x) ? undefined : x)}
			value={value ?? Number.NaN}
		/>
	);
}

function Text({
	label,
	testId,
	value,
	onChange,
	maxLength,
	multiline,
}: {
	label: string;
	testId: string;
	value: string | undefined;
	onChange: (v: string) => void;
	maxLength?: number;
	multiline?: boolean;
}) {
	return (
		<TextField
			data-testid={testId}
			label={label}
			maxLength={maxLength}
			multiline={multiline}
			onChange={onChange}
			value={value ?? ""}
		/>
	);
}

/** The form is mounted when the dialog opens, so it starts from the saved report each time. */
function FinancialForm({
	client,
	report,
	onClose,
}: {
	client: Client;
	report: FinancialReport | undefined;
	onClose: () => void;
}) {
	const session = useSession();
	const [f, setF] = useState<Form>(() => {
		const {
			id: _id,
			fkClientID: _c,
			DateCompleted: _d,
			...rest
		} = report ?? {};
		return rest as Form;
	});
	const set = <K extends keyof Form>(k: K, v: Form[K]) =>
		setF((prev) => ({ ...prev, [k]: v }));

	const combined = n(f.SpousesIncome) + n(f.NetMonthlyIncome);
	const totalMonthly =
		n(f.RentMortgage) +
		n(f.SupportPayments) +
		n(f.CarPayment) +
		n(f.CreditCards) +
		n(f.Loans) +
		n(f.Other);

	const save = () => {
		const data = {
			...f,
			DateCompleted: localDate(),
			CombinedIncome: combined,
			TotalMonthly: totalMonthly,
		};
		const userId = session?.id ?? "";
		if (report) {
			updateFinancialReport(report.id, data);
			logAudit({
				entity: "FinancialReport",
				recordId: report.id,
				action: "Updated",
				userId,
			});
		} else {
			const created = createFinancialReport({ fkClientID: client.id, ...data });
			logAudit({
				entity: "FinancialReport",
				recordId: created.id,
				action: "Created",
				userId,
			});
		}
		toast.success("Financial information saved");
		onClose();
	};

	return (
		<FormDialog
			extraActions={
				<Button
					data-testid="clients-financial-report-btn-print"
					disabledReason={report ? undefined : "Save the form first."}
					isDisabled={!report}
					onPress={() => toast.success("PDF ready")}
					variant="secondary"
				>
					Print
				</Button>
			}
			isOpen
			onOpenChange={(open) => {
				if (!open) onClose();
			}}
			onSubmit={save}
			requiredNote={false}
			size="lg"
			slug="clients-financial-report"
			submitLabel="Save"
			title={`Client Financial Information: ${clientFullName(client)}`}
		>
			<FormSection>
				<FieldSpan span={2}>
					<ReadOnlyField label="Date Completed">
						<span data-testid="input-financial-date-completed">
							{report ? formatDate(report.DateCompleted) : ""}
						</span>
					</ReadOnlyField>
				</FieldSpan>
				<FieldSpan span={2}>
					<ReadOnlyField label="Combined Income">
						<span data-testid="input-financial-combined-income">
							{formatMoney(combined)}
						</span>
					</ReadOnlyField>
				</FieldSpan>
				<FieldSpan span={2}>
					<ReadOnlyField label="Total Monthly">
						<span data-testid="input-financial-total-monthly">
							{formatMoney(totalMonthly)}
						</span>
					</ReadOnlyField>
				</FieldSpan>
			</FormSection>

			<FormSection title="Personal Information">
				<FieldSpan span={2}>
					<Count
						label="Age"
						onChange={(v) => set("Age", v)}
						testId="input-financial-age"
						value={f.Age}
					/>
				</FieldSpan>
				<FieldSpan span={2}>
					<Text
						label="Marital Status"
						maxLength={50}
						onChange={(v) => set("MaritalStatus", v)}
						testId="input-financial-marital-status"
						value={f.MaritalStatus}
					/>
				</FieldSpan>
				<FieldSpan span={3}>
					<Count
						label="Number of Dependants/Children"
						onChange={(v) => set("NumDependantsChildren", v)}
						testId="input-financial-dependants"
						value={f.NumDependantsChildren}
					/>
				</FieldSpan>
				<FieldSpan span={3}>
					<Text
						label="Ages"
						maxLength={50}
						onChange={(v) => set("Ages", v)}
						testId="input-financial-ages"
						value={f.Ages}
					/>
				</FieldSpan>
				<FieldSpan span={3}>
					<Text
						label="Employment Type"
						maxLength={12}
						onChange={(v) => set("EmploymentType", v)}
						testId="input-financial-employment-type"
						value={f.EmploymentType}
					/>
				</FieldSpan>
				<FieldSpan span={3}>
					<Text
						label="Occupation and Position"
						maxLength={100}
						onChange={(v) => set("OccupationAndPosition", v)}
						testId="input-financial-occupation"
						value={f.OccupationAndPosition}
					/>
				</FieldSpan>
			</FormSection>

			<FormSection title="Income">
				<FieldSpan span={2}>
					<Money
						label="Net Monthly Income"
						onChange={(v) => set("NetMonthlyIncome", v)}
						testId="input-financial-net-monthly-income"
						value={f.NetMonthlyIncome}
					/>
				</FieldSpan>
				<FieldSpan span={4}>
					<Text
						label="Source of Income"
						maxLength={100}
						onChange={(v) => set("Source", v)}
						testId="input-financial-source"
						value={f.Source}
					/>
				</FieldSpan>
				<FieldSpan span={2}>
					<Money
						label="Spouse's Income"
						onChange={(v) => set("SpousesIncome", v)}
						testId="input-financial-spouses-income"
						value={f.SpousesIncome}
					/>
				</FieldSpan>
				<FieldSpan span={2}>
					<Text
						label="Spouse's Occupation"
						maxLength={100}
						onChange={(v) => set("SpousesOccupation", v)}
						testId="input-financial-spouses-occupation"
						value={f.SpousesOccupation}
					/>
				</FieldSpan>
			</FormSection>

			<FormSection title="Monthly Expenses">
				<FieldSpan span={2}>
					<Money
						label="Rent/Mortgage"
						onChange={(v) => set("RentMortgage", v)}
						testId="input-financial-rent-mortgage"
						value={f.RentMortgage}
					/>
				</FieldSpan>
				<FieldSpan span={2}>
					<Money
						label="Support Payments"
						onChange={(v) => set("SupportPayments", v)}
						testId="input-financial-support-payments"
						value={f.SupportPayments}
					/>
				</FieldSpan>
				<FieldSpan span={2}>
					<Money
						label="Car Payment"
						onChange={(v) => set("CarPayment", v)}
						testId="input-financial-car-payment"
						value={f.CarPayment}
					/>
				</FieldSpan>
				<FieldSpan span={2}>
					<Money
						label="Credit Cards"
						onChange={(v) => set("CreditCards", v)}
						testId="input-financial-credit-cards"
						value={f.CreditCards}
					/>
				</FieldSpan>
				<FieldSpan span={2}>
					<Money
						label="Loans"
						onChange={(v) => set("Loans", v)}
						testId="input-financial-loans"
						value={f.Loans}
					/>
				</FieldSpan>
				<FieldSpan span={2}>
					<Money
						label="Other"
						onChange={(v) => set("Other", v)}
						testId="input-financial-other"
						value={f.Other}
					/>
				</FieldSpan>
			</FormSection>

			<FormSection title="Vehicle and Insurance">
				<FieldSpan span={2}>
					<Checkbox
						data-testid="input-financial-vehicle-sold"
						isSelected={f.StatusSold ?? false}
						onChange={(v) => set("StatusSold", v)}
					>
						Vehicle sold
					</Checkbox>
				</FieldSpan>
				<FieldSpan span={2}>
					<Checkbox
						data-testid="input-financial-vehicle-insured"
						isSelected={f.StatusInsured ?? false}
						onChange={(v) => set("StatusInsured", v)}
					>
						Vehicle insured
					</Checkbox>
				</FieldSpan>
				<FieldSpan span={2}>
					<Checkbox
						data-testid="input-financial-vehicle-parked"
						isSelected={f.StatusParked ?? false}
						onChange={(v) => set("StatusParked", v)}
					>
						Vehicle parked
					</Checkbox>
				</FieldSpan>
				<FieldSpan span={3}>
					<Money
						label="Vehicle Value"
						onChange={(v) => set("VehicleValue", v)}
						testId="input-financial-vehicle-value"
						value={f.VehicleValue}
					/>
				</FieldSpan>
				<FieldSpan span={3}>
					<Checkbox
						data-testid="input-financial-insurance-cancelled"
						isSelected={f.ClientAwareInsuranceCancelled ?? false}
						onChange={(v) => set("ClientAwareInsuranceCancelled", v)}
					>
						Client aware insurance was cancelled
					</Checkbox>
				</FieldSpan>
				<FieldSpan span={6}>
					<Text
						label="Insurance History"
						multiline
						onChange={(v) => set("InsuranceHistory", v)}
						testId="input-financial-insurance-history"
						value={f.InsuranceHistory}
					/>
				</FieldSpan>
				<FieldSpan span={6}>
					<Text
						label="Reason Vehicle Driven"
						multiline
						onChange={(v) => set("ReasonVehicleDriven", v)}
						testId="input-financial-reason-driven"
						value={f.ReasonVehicleDriven}
					/>
				</FieldSpan>
				<FieldSpan span={6}>
					<Text
						label="Other Information"
						multiline
						onChange={(v) => set("OtherInformation", v)}
						testId="input-financial-other-information"
						value={f.OtherInformation}
					/>
				</FieldSpan>
			</FormSection>
		</FormDialog>
	);
}

/** SCR-CLI-06: the client's financial information form, opened by `?dialog=clients-financial-report`. */
export function ClientsFinancialReportDialog({ client }: { client: Client }) {
	const d = useDialogParam("clients-financial-report", { clear: [] });
	const report = useFinancialReports().find((r) => r.fkClientID === client.id);
	if (!d.isOpen) return null;
	return <FinancialForm client={client} onClose={d.close} report={report} />;
}
