"use client";

import { useMemo, useState } from "react";
import { useAgentCompanies } from "@/entities/agent-company";
import { useBankAccounts } from "@/entities/bank-account";
import { useBankTypes } from "@/entities/bank-type";
import {
	type ProgramSettings,
	updateProgramSettings,
	useProgramSettings,
} from "@/entities/program-settings";
import { useTaxRates } from "@/entities/tax-rate";
import {
	AdminOnly,
	auditChanges,
	type FieldIssue,
	HistoryUrlDialog,
	rangeError,
	SetupNav,
	useFieldIssues,
} from "@/features/firm-setup-core";
import { msg } from "@/shared/lib/messages";
import { useSession } from "@/shared/lib/session";
import { useDialogParam } from "@/shared/lib/use-dialog-param";
import {
	CAD,
	Checkbox,
	ComboBox,
	FieldSpan,
	FileField,
	FormPage,
	FormSection,
	NumberField,
	Select,
	type SelectOption,
	TextField,
	toast,
} from "@/shared/ui";

const NONE = "__none";
/** Marks the saved default that is no longer a valid choice (BR-FIRM-11, 25). */
const STALE = "(inactive)";
const GST_FORMAT = /^\d{9}RT\d{4}$/;
const IMAGE_TYPES = ["image/png", "image/jpeg"];

interface Draft {
	companyName: string;
	companyNameLegal: string;
	customer: string;
	gst: string;
	cityForAff: string;
	defaultCity: string;
	bankName: string;
	companyInstall: string | null;
	letterhead: string | undefined;
	signature: string | undefined;
	signerName: string;
	letterheadBottom: string;
	clientLetterBottom: string;
	invoiceBottom: string;
	timeout: number;
	daysCheque: number;
	courtCosts: number;
	visa: number;
	mc: number;
	amex: number;
	taxRate: string;
	defaultGen: string;
	defaultGenCard: string;
	defaultTrust: string;
	defaultTrustCard: string;
	firstName: boolean;
	showFileNumber: boolean;
}

const num = (v: number | undefined) => v ?? Number.NaN;
const opt = (v: number) => (Number.isNaN(v) ? undefined : v);
const text = (v: string) => v.trim() || undefined;

function draftOf(s: ProgramSettings | undefined): Draft {
	return {
		companyName: s?.CompanyName ?? "",
		companyNameLegal: s?.CompanyNameLegal ?? "",
		customer: s?.Customer ?? "",
		gst: s?.CompanyGST ?? "",
		cityForAff: s?.CompanyCityForAff ?? "",
		defaultCity: s?.DefaultCity ?? "",
		bankName: s?.CompanyBankName ?? "",
		companyInstall: s?.fkCompanyInstallID ?? null,
		letterhead: s?.LetterHeadFile,
		signature: s?.SignatureFile,
		signerName: s?.["11BDefaultAgentName"] ?? "",
		letterheadBottom: s?.LetterHeadBottom ?? "",
		clientLetterBottom: s?.ClientLetterBottom ?? "",
		invoiceBottom: s?.InvoiceBottomPayable ?? "",
		timeout: num(s?.LoginTimeoutMin),
		daysCheque: num(s?.DaysChequeClears),
		courtCosts: num(s?.CurrentCourtCosts),
		visa: num(s?.VisaPercent),
		mc: num(s?.MCPercent),
		amex: num(s?.AmexPercent),
		taxRate: s?.fkTaxRateID ?? NONE,
		defaultGen: s?.DefaultGen ?? NONE,
		defaultGenCard: s?.DefaultGenAccountCreditCard ?? NONE,
		defaultTrust: s?.DefaultTrust ?? NONE,
		defaultTrustCard: s?.DefaultTrustAccountCreditCard ?? NONE,
		firstName: s?.ynPaoloLetterStyle ?? false,
		showFileNumber: s?.ynShowFileNumber ?? false,
	};
}

/** The saved file as a File, so FileField can show its name. */
function savedFile(name: string | undefined): File | null {
	return name ? new File([name], name) : null;
}

/** Office-wide program settings: one record, `pgs-0001` (REQ-FIRM-02). */
export default function FirmSetupSettingsPage() {
	return (
		<AdminOnly>
			<SettingsForm />
		</AdminOnly>
	);
}

function SettingsForm() {
	const userId = useSession()?.id ?? "";
	const [settings] = useProgramSettings();
	const taxes = useTaxRates();
	const accounts = useBankAccounts();
	const bankTypes = useBankTypes();
	const companies = useAgentCompanies();
	const history = useDialogParam("firm-setup-history", {
		clear: ["entity", "record"],
	});
	const [draft, setDraft] = useState<Draft>(() => draftOf(settings));
	const [files, setFiles] = useState<{
		letterhead: File | null;
		signature: File | null;
	}>(() => ({
		letterhead: savedFile(settings?.LetterHeadFile),
		signature: savedFile(settings?.SignatureFile),
	}));
	const [saving, setSaving] = useState(false);
	const issues = useFieldIssues();
	const set = <K extends keyof Draft>(key: K, value: Draft[K]) => {
		setDraft((d) => ({ ...d, [key]: value }));
		issues.clear(key);
	};

	const none: SelectOption = { id: NONE, label: "None" };
	const options = useMemo(() => {
		const typeId = (code: string) =>
			bankTypes.find((t) => t.SystemCode === code)?.id;
		const accountsOf = (code: string, current: string) =>
			accounts
				.filter(
					(a) =>
						a.fkBankTypeID === typeId(code) &&
						((a.ynIsActive && !a.ynDeleted) || a.id === current),
				)
				.map((a) => ({
					id: a.id,
					label:
						a.ynIsActive && !a.ynDeleted
							? a.AccountName
							: `${a.AccountName} ${STALE}`,
				}));
		return {
			tax: taxes
				.filter(
					(t) =>
						((t.ynIsActive && !t.ynDeleted) || t.id === draft.taxRate) &&
						!t.SystemCode,
				)
				.map((t) => ({
					id: t.id,
					label: `${t.TaxRateName} (${t.TaxRate}%)${t.ynIsActive && !t.ynDeleted ? "" : ` ${STALE}`}`,
				})),
			gen: accountsOf("general", draft.defaultGen),
			genCard: accountsOf("general", draft.defaultGenCard),
			trust: accountsOf("trust", draft.defaultTrust),
			trustCard: accountsOf("trust", draft.defaultTrustCard),
			companies: companies
				.filter(
					(c) =>
						(c.ynIsActive && !c.ynDeleted) || c.id === draft.companyInstall,
				)
				.map((c) => ({ id: c.id, label: c.CompanyName })),
		};
	}, [taxes, accounts, bankTypes, companies, draft]);

	if (!settings) return null;

	const reset = () => {
		setDraft(draftOf(settings));
		setFiles({
			letterhead: savedFile(settings.LetterHeadFile),
			signature: savedFile(settings.SignatureFile),
		});
		issues.replace({});
	};

	const submit = () => {
		const found: Record<string, FieldIssue> = {};
		const range = (
			key: string,
			field: string,
			label: string,
			value: number,
			min: number,
			max: number,
			idx: number,
			required = false,
		) => {
			if (Number.isNaN(value)) {
				if (required) found[key] = { field, label };
			} else if (value < min || value > max)
				found[key] = { field, label, message: rangeError(label, idx) };
		};
		range(
			"timeout",
			"input-settings-login-timeout",
			"Session Timeout (minutes)",
			draft.timeout,
			5,
			480,
			3,
			true,
		);
		range(
			"daysCheque",
			"input-settings-days-cheque-clears",
			"Days for Cheques to Clear",
			draft.daysCheque,
			0,
			30,
			4,
			true,
		);
		range(
			"courtCosts",
			"input-settings-court-costs",
			"Current Court Costs",
			draft.courtCosts,
			0,
			Number.POSITIVE_INFINITY,
			5,
		);
		const percent = (key: string, field: string, label: string, v: number) => {
			range(key, field, label, v, 0, 100, 1);
			if (!found[key] && !Number.isNaN(v) && Math.round(v * 100) !== v * 100)
				found[key] = {
					field,
					label,
					message: `${label} ${msg("MSG_GLOBAL_E31")}`,
				};
		};
		percent("visa", "input-settings-visa-percent", "Visa Fee (%)", draft.visa);
		percent("mc", "input-settings-mc-percent", "Mastercard Fee (%)", draft.mc);
		percent("amex", "input-settings-amex-percent", "Amex Fee (%)", draft.amex);
		const defaults: [keyof Draft, string, string, SelectOption[]][] = [
			["taxRate", "select-settings-tax-rate", "Default Tax Rate", options.tax],
			[
				"defaultGen",
				"select-settings-default-gen",
				"Default General Account",
				options.gen,
			],
			[
				"defaultGenCard",
				"select-settings-default-gen-credit-card",
				"Default General Account (Credit Card)",
				options.genCard,
			],
			[
				"defaultTrust",
				"select-settings-default-trust",
				"Default Trust Account",
				options.trust,
			],
			[
				"defaultTrustCard",
				"select-settings-default-trust-credit-card",
				"Default Trust Account (Credit Card)",
				options.trustCard,
			],
		];
		for (const [key, field, label, list] of defaults) {
			const chosen = list.find((o) => o.id === draft[key]);
			if (chosen?.label.endsWith(STALE))
				found[key] = { field, label, message: msg("MSG_FIRM_E07") };
		}
		if (draft.gst.trim() && !GST_FORMAT.test(draft.gst.trim()))
			found.gst = {
				field: "input-settings-gst",
				label: "GST/HST Number",
				message: `GST/HST Number ${msg("MSG_GLOBAL_E31")}`,
			};
		issues.replace(found);
		if (Object.keys(found).length) return;

		setSaving(true);
		const pick = (v: string) => (v === NONE ? undefined : v);
		const values = {
			CompanyName: text(draft.companyName),
			CompanyNameLegal: text(draft.companyNameLegal),
			Customer: text(draft.customer),
			CompanyGST: text(draft.gst),
			CompanyCityForAff: text(draft.cityForAff),
			DefaultCity: text(draft.defaultCity),
			CompanyBankName: text(draft.bankName),
			fkCompanyInstallID: draft.companyInstall ?? undefined,
			LetterHeadFile: files.letterhead?.name,
			SignatureFile: files.signature?.name,
			"11BDefaultAgentName": text(draft.signerName),
			LetterHeadBottom: text(draft.letterheadBottom),
			ClientLetterBottom: text(draft.clientLetterBottom),
			InvoiceBottomPayable: text(draft.invoiceBottom),
			LoginTimeoutMin: draft.timeout,
			DaysChequeClears: draft.daysCheque,
			CurrentCourtCosts: opt(draft.courtCosts),
			VisaPercent: opt(draft.visa),
			MCPercent: opt(draft.mc),
			AmexPercent: opt(draft.amex),
			fkTaxRateID: pick(draft.taxRate),
			DefaultGen: pick(draft.defaultGen),
			DefaultGenAccountCreditCard: pick(draft.defaultGenCard),
			DefaultTrust: pick(draft.defaultTrust),
			DefaultTrustAccountCreditCard: pick(draft.defaultTrustCard),
			ynPaoloLetterStyle: draft.firstName,
			ynShowFileNumber: draft.showFileNumber,
		};
		const name = (list: { id: string; label: string }[], id?: string) =>
			list.find((o) => o.id === id)?.label ?? id;
		updateProgramSettings(settings.id, values);
		auditChanges("ProgramSettings", settings.id, userId, [
			["Company Name", settings.CompanyName, values.CompanyName],
			[
				"Legal Company Name",
				settings.CompanyNameLegal,
				values.CompanyNameLegal,
			],
			["Customer", settings.Customer, values.Customer],
			["GST/HST Number", settings.CompanyGST, values.CompanyGST],
			[
				"City for Affidavits",
				settings.CompanyCityForAff,
				values.CompanyCityForAff,
			],
			["Default City", settings.DefaultCity, values.DefaultCity],
			[
				"Bank Name for Trust Documents",
				settings.CompanyBankName,
				values.CompanyBankName,
			],
			[
				"Agent Company of This Office",
				name(options.companies, settings.fkCompanyInstallID),
				name(options.companies, values.fkCompanyInstallID),
			],
			["Letterhead Image", settings.LetterHeadFile, values.LetterHeadFile],
			["Signature Image", settings.SignatureFile, values.SignatureFile],
			[
				"Signer Name",
				settings["11BDefaultAgentName"],
				values["11BDefaultAgentName"],
			],
			["Letterhead Footer", settings.LetterHeadBottom, values.LetterHeadBottom],
			[
				"Client Letter Footer",
				settings.ClientLetterBottom,
				values.ClientLetterBottom,
			],
			[
				"Invoice Payment Instructions",
				settings.InvoiceBottomPayable,
				values.InvoiceBottomPayable,
			],
			[
				"Session Timeout (minutes)",
				settings.LoginTimeoutMin,
				values.LoginTimeoutMin,
			],
			[
				"Days for Cheques to Clear",
				settings.DaysChequeClears,
				values.DaysChequeClears,
			],
			[
				"Current Court Costs",
				settings.CurrentCourtCosts,
				values.CurrentCourtCosts,
			],
			["Visa Fee (%)", settings.VisaPercent, values.VisaPercent],
			["Mastercard Fee (%)", settings.MCPercent, values.MCPercent],
			["Amex Fee (%)", settings.AmexPercent, values.AmexPercent],
			[
				"Default Tax Rate",
				name(options.tax, settings.fkTaxRateID),
				name(options.tax, values.fkTaxRateID),
			],
			[
				"Default General Account",
				name(options.gen, settings.DefaultGen),
				name(options.gen, values.DefaultGen),
			],
			[
				"Default General Account (Credit Card)",
				name(options.genCard, settings.DefaultGenAccountCreditCard),
				name(options.genCard, values.DefaultGenAccountCreditCard),
			],
			[
				"Default Trust Account",
				name(options.trust, settings.DefaultTrust),
				name(options.trust, values.DefaultTrust),
			],
			[
				"Default Trust Account (Credit Card)",
				name(options.trustCard, settings.DefaultTrustAccountCreditCard),
				name(options.trustCard, values.DefaultTrustAccountCreditCard),
			],
			[
				"Greet by first name on non-engagement letters",
				settings.ynPaoloLetterStyle,
				values.ynPaoloLetterStyle,
			],
			[
				"Show file number on non-engagement letters",
				settings.ynShowFileNumber,
				values.ynShowFileNumber,
			],
		]);
		toast.success("Settings saved");
		setSaving(false);
	};

	const select = (
		key:
			| "taxRate"
			| "defaultGen"
			| "defaultGenCard"
			| "defaultTrust"
			| "defaultTrustCard",
		testid: string,
		label: string,
		list: SelectOption[],
	) => (
		<FieldSpan span={3}>
			<Select
				data-testid={testid}
				{...issues.props(key)}
				label={label}
				onChange={(k) => set(key, k === null ? NONE : String(k))}
				options={[none, ...list]}
				value={draft[key]}
			/>
		</FieldSpan>
	);

	const percent = (
		key: "visa" | "mc" | "amex",
		testid: string,
		label: string,
	) => (
		<FieldSpan span={2}>
			<NumberField
				data-testid={testid}
				{...issues.props(key)}
				label={label}
				onChange={(v) => set(key, v)}
				value={draft[key]}
			/>
		</FieldSpan>
	);

	return (
		<>
			<FormPage
				before={<SetupNav />}
				breadcrumbs={[
					{ label: "Firm Setup", href: "/firm-setup" },
					{ label: "Settings" },
				]}
				errors={issues.summary}
				isPending={saving}
				more={[
					{
						id: "history",
						label: "History",
						"data-testid": "firm-setup-settings-btn-history",
						onAction: () =>
							history.openWith({
								entity: "ProgramSettings",
								record: "pgs-0001",
							}),
					},
				]}
				onCancel={reset}
				onSubmit={submit}
				slug="firm-setup-settings"
				submitLabel="Save"
				title="Settings"
			>
				<FormSection title="Company">
					<FieldSpan span={3}>
						<TextField
							data-testid="input-settings-company-name"
							label="Company Name"
							onChange={(v) => set("companyName", v)}
							value={draft.companyName}
						/>
					</FieldSpan>
					<FieldSpan span={3}>
						<TextField
							data-testid="input-settings-company-name-legal"
							label="Legal Company Name"
							onChange={(v) => set("companyNameLegal", v)}
							value={draft.companyNameLegal}
						/>
					</FieldSpan>
					<FieldSpan span={3}>
						<TextField
							data-testid="input-settings-customer"
							label="Customer"
							onChange={(v) => set("customer", v)}
							value={draft.customer}
						/>
					</FieldSpan>
					<FieldSpan span={3}>
						<TextField
							data-testid="input-settings-gst"
							description="Format: 123456789RT0001"
							{...issues.props("gst")}
							label="GST/HST Number"
							onChange={(v) => set("gst", v)}
							value={draft.gst}
						/>
					</FieldSpan>
					<FieldSpan span={3}>
						<TextField
							data-testid="input-settings-city-for-aff"
							label="City for Affidavits"
							onChange={(v) => set("cityForAff", v)}
							value={draft.cityForAff}
						/>
					</FieldSpan>
					<FieldSpan span={3}>
						<TextField
							data-testid="input-settings-default-city"
							label="Default City"
							maxLength={20}
							onChange={(v) => set("defaultCity", v)}
							value={draft.defaultCity}
						/>
					</FieldSpan>
					<FieldSpan span={3}>
						<TextField
							data-testid="input-settings-company-bank-name"
							label="Bank Name for Trust Documents"
							onChange={(v) => set("bankName", v)}
							value={draft.bankName}
						/>
					</FieldSpan>
					<FieldSpan span={3}>
						<ComboBox
							data-testid="input-settings-company-install"
							label="Agent Company of This Office"
							onSelectionChange={(k) =>
								set("companyInstall", k === null ? null : String(k))
							}
							options={options.companies}
							selectedKey={draft.companyInstall}
						/>
					</FieldSpan>
				</FormSection>
				<FormSection title="Letterhead and signature">
					<FieldSpan span={3}>
						<FileField
							acceptedFileTypes={IMAGE_TYPES}
							data-testid="input-settings-letterhead-file"
							label="Letterhead Image"
							onChange={(f) => setFiles((x) => ({ ...x, letterhead: f }))}
							value={files.letterhead}
						/>
					</FieldSpan>
					<FieldSpan span={3}>
						<FileField
							acceptedFileTypes={IMAGE_TYPES}
							data-testid="input-settings-signature-file"
							label="Signature Image"
							onChange={(f) => setFiles((x) => ({ ...x, signature: f }))}
							value={files.signature}
						/>
					</FieldSpan>
					<FieldSpan span={3}>
						<TextField
							data-testid="input-settings-signer-name"
							label="Signer Name"
							onChange={(v) => set("signerName", v)}
							value={draft.signerName}
						/>
					</FieldSpan>
					<FieldSpan span={6}>
						<TextField
							data-testid="input-settings-letterhead-bottom"
							label="Letterhead Footer"
							multiline
							onChange={(v) => set("letterheadBottom", v)}
							rows={3}
							value={draft.letterheadBottom}
						/>
					</FieldSpan>
					<FieldSpan span={6}>
						<TextField
							data-testid="input-settings-client-letter-bottom"
							label="Client Letter Footer"
							multiline
							onChange={(v) => set("clientLetterBottom", v)}
							rows={3}
							value={draft.clientLetterBottom}
						/>
					</FieldSpan>
					<FieldSpan span={6}>
						<TextField
							data-testid="input-settings-invoice-bottom"
							label="Invoice Payment Instructions"
							multiline
							onChange={(v) => set("invoiceBottom", v)}
							rows={4}
							value={draft.invoiceBottom}
						/>
					</FieldSpan>
				</FormSection>
				<FormSection title="Session and cheques">
					<FieldSpan span={2}>
						<NumberField
							data-testid="input-settings-login-timeout"
							{...issues.props("timeout")}
							isRequired
							label="Session Timeout (minutes)"
							onChange={(v) => set("timeout", v)}
							value={draft.timeout}
						/>
					</FieldSpan>
					<FieldSpan span={2}>
						<NumberField
							data-testid="input-settings-days-cheque-clears"
							{...issues.props("daysCheque")}
							isRequired
							label="Days for Cheques to Clear"
							onChange={(v) => set("daysCheque", v)}
							value={draft.daysCheque}
						/>
					</FieldSpan>
					<FieldSpan span={2}>
						<NumberField
							data-testid="input-settings-court-costs"
							formatOptions={CAD}
							{...issues.props("courtCosts")}
							label="Current Court Costs"
							onChange={(v) => set("courtCosts", v)}
							value={draft.courtCosts}
						/>
					</FieldSpan>
				</FormSection>
				<FormSection title="Card fees">
					{percent("visa", "input-settings-visa-percent", "Visa Fee (%)")}
					{percent("mc", "input-settings-mc-percent", "Mastercard Fee (%)")}
					{percent("amex", "input-settings-amex-percent", "Amex Fee (%)")}
				</FormSection>
				<FormSection title="Defaults">
					{select(
						"taxRate",
						"select-settings-tax-rate",
						"Default Tax Rate",
						options.tax,
					)}
					{select(
						"defaultGen",
						"select-settings-default-gen",
						"Default General Account",
						options.gen,
					)}
					{select(
						"defaultGenCard",
						"select-settings-default-gen-credit-card",
						"Default General Account (Credit Card)",
						options.genCard,
					)}
					{select(
						"defaultTrust",
						"select-settings-default-trust",
						"Default Trust Account",
						options.trust,
					)}
					{select(
						"defaultTrustCard",
						"select-settings-default-trust-credit-card",
						"Default Trust Account (Credit Card)",
						options.trustCard,
					)}
				</FormSection>
				<FormSection title="Letters">
					<FieldSpan span={6}>
						<Checkbox
							data-testid="input-settings-first-name-greeting"
							isSelected={draft.firstName}
							onChange={(v) => set("firstName", v)}
						>
							Greet by first name on non-engagement letters
						</Checkbox>
					</FieldSpan>
					<FieldSpan span={6}>
						<Checkbox
							data-testid="input-settings-show-file-number"
							isSelected={draft.showFileNumber}
							onChange={(v) => set("showFileNumber", v)}
						>
							Show file number on non-engagement letters
						</Checkbox>
					</FieldSpan>
				</FormSection>
			</FormPage>
			<HistoryUrlDialog />
		</>
	);
}
