"use client";

import { parseDate } from "@internationalized/date";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { logAudit } from "@/entities/audit-entry";
import {
	type Client,
	type ClientInput,
	createClient,
	updateClient,
} from "@/entities/client";
import { useProgramSettings } from "@/entities/program-settings";
import { localDate } from "@/shared/lib/format";
import { msg } from "@/shared/lib/messages";
import { useSession } from "@/shared/lib/session";
import {
	Banner,
	Button,
	Checkbox,
	DatePicker,
	type FieldErrorRef,
	FieldSpan,
	FileField,
	FormPage,
	FormSection,
	ReasonDialog,
	Select,
	type SelectOption,
	TextField,
	toast,
} from "@/shared/ui";
import { clientFullName } from "./client-name";
import { conflictLines, runConflictCheck } from "./conflict-check";
import { useClientOptions } from "./use-client-options";

const NONE = "none";

/** Canadian province and territory codes (BR: they decide whether Postal is checked). */
const CANADA = [
	"AB",
	"BC",
	"MB",
	"NB",
	"NL",
	"NS",
	"NT",
	"NU",
	"ON",
	"PE",
	"QC",
	"SK",
	"YT",
];
const POSTAL = /^[A-Za-z]\d[A-Za-z] ?\d[A-Za-z]\d$/;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

type TextKey =
	| "IntakeDate"
	| "FirstName"
	| "Lastname"
	| "Birthday"
	| "DriversLicence"
	| "fkLicenceTypeID"
	| "fkGenderID"
	| "Occupation"
	| "Address"
	| "City"
	| "Prov"
	| "Postal"
	| "homephone"
	| "businessphone"
	| "Ext"
	| "Cell"
	| "Fax"
	| "Email"
	| "fkContactMethod"
	| "AltBilling"
	| "Notes"
	| "CVORNumber"
	| "AuthorizedRelationship"
	| "AuthorizedPhone"
	| "AuthorizedEmail"
	| "fkSourceID"
	| "fkLanguageID"
	| "fkCompanyID"
	| "kBillingCompanyID";

type Values = Record<TextKey, string> & { ynBusiness: boolean };

const TEXT_KEYS: TextKey[] = [
	"IntakeDate",
	"FirstName",
	"Lastname",
	"Birthday",
	"DriversLicence",
	"fkLicenceTypeID",
	"fkGenderID",
	"Occupation",
	"Address",
	"City",
	"Prov",
	"Postal",
	"homephone",
	"businessphone",
	"Ext",
	"Cell",
	"Fax",
	"Email",
	"fkContactMethod",
	"AltBilling",
	"Notes",
	"CVORNumber",
	"AuthorizedRelationship",
	"AuthorizedPhone",
	"AuthorizedEmail",
	"fkSourceID",
	"fkLanguageID",
	"fkCompanyID",
	"kBillingCompanyID",
];

function initialValues(
	client: Client | undefined,
	defaults: { lastname?: string; city?: string },
): Values {
	const v = { ynBusiness: client?.ynBusiness ?? false } as Values;
	for (const k of TEXT_KEYS) v[k] = client?.[k] ?? "";
	if (!client) {
		v.IntakeDate = localDate();
		v.Lastname = defaults.lastname ?? "";
		v.City = defaults.city ?? "";
	}
	return v;
}

interface FieldError {
	testId: string;
	label: string;
	/** Text under the field (format errors); a missing required field only turns the field red. */
	message?: string;
}

/** A value of the text keys as the patch and the audit see it: trimmed, empty means not set. */
function clean(v: string): string | undefined {
	const t = v.trim();
	return t === "" ? undefined : t;
}

function Pick({
	label,
	testId,
	value,
	options,
	onChange,
}: {
	label: string;
	testId: string;
	value: string;
	options: SelectOption[];
	onChange: (v: string) => void;
}) {
	return (
		<Select
			data-testid={testId}
			label={label}
			onSelectionChange={(k) =>
				onChange(k === NONE || k === null ? "" : String(k))
			}
			options={[{ id: NONE, label: "None" }, ...options]}
			selectedKey={value === "" ? NONE : value}
		/>
	);
}

/** SCR-CLI-01: create and edit a client on a page of its own (`page-clients-detail`).
 *  Create navigates by itself (to the new client, and to the conflict check when something matches);
 *  Save of an edit and Cancel both call `onDone`. */
export function ClientForm({
	client,
	defaultLastname,
	onDone,
}: {
	client?: Client;
	defaultLastname?: string;
	onDone?: () => void;
}) {
	const router = useRouter();
	const session = useSession();
	const [settings] = useProgramSettings();
	const options = useClientOptions(client);
	const [v, setV] = useState<Values>(() =>
		initialValues(client, {
			lastname: defaultLastname,
			city: settings?.DefaultCity,
		}),
	);
	const [file, setFile] = useState<File | null>(null);
	const [fileError, setFileError] = useState<string>();
	const [errors, setErrors] = useState<FieldError[]>([]);
	const [removing, setRemoving] = useState(false);

	const set = <K extends keyof Values>(key: K, value: Values[K]) =>
		setV((prev) => ({ ...prev, [key]: value }));
	const errorOf = (testId: string) => errors.find((e) => e.testId === testId);
	const invalid = (testId: string) => Boolean(errorOf(testId));
	const message = (testId: string) => errorOf(testId)?.message;

	const isDiscrete =
		v.fkContactMethod !== "" && options.discreteIds.has(v.fkContactMethod);

	const validate = (): FieldError[] => {
		const out: FieldError[] = [];
		const bad = (testId: string, label: string) =>
			out.push({
				testId,
				label,
				message: `${label} ${msg("MSG_GLOBAL_E31")}`,
			});
		if (v.Lastname.trim() === "")
			out.push({ testId: "input-client-last-name", label: "Last Name" });
		if (v.Birthday && v.Birthday > localDate())
			bad("input-client-birthday", "Birthday");
		if (
			v.Postal.trim() !== "" &&
			CANADA.includes(v.Prov.trim().toUpperCase()) &&
			!POSTAL.test(v.Postal.trim())
		)
			bad("input-client-postal", "Postal Code");
		if (v.Email.trim() !== "" && !EMAIL.test(v.Email.trim()))
			bad("input-client-email", "Email");
		if (
			v.AuthorizedEmail.trim() !== "" &&
			!EMAIL.test(v.AuthorizedEmail.trim())
		)
			bad("input-client-authorized-email", "Authorized Email");
		return out;
	};

	const submit = () => {
		const found = validate();
		setErrors(found);
		if (found.length > 0 || fileError) return;
		const userId = session?.id ?? "";
		const patch: Partial<Record<TextKey, string | undefined>> = {};
		for (const k of TEXT_KEYS) patch[k] = clean(v[k]);
		patch.IntakeDate = clean(v.IntakeDate) ?? localDate();
		const picture = file ? { ClientImageFile: file.name } : {};

		if (client) {
			const next = { ...patch, ynBusiness: v.ynBusiness, ...picture };
			updateClient(client.id, next);
			const prev = client as unknown as Record<string, unknown>;
			for (const [field, value] of Object.entries(next)) {
				const before = prev[field] ?? "";
				const after = value ?? "";
				if (before === after) continue;
				logAudit({
					entity: "Client",
					recordId: client.id,
					action: "Updated",
					field,
					oldValue: before as string | boolean,
					newValue: after as string | boolean,
					userId,
				});
			}
			toast.success("Client saved");
			onDone?.();
			return;
		}

		const input = {
			...patch,
			Lastname: v.Lastname.trim(),
			IntakeDate: patch.IntakeDate ?? localDate(),
			ynBusiness: v.ynBusiness,
			ynDeleted: false,
			...picture,
		} as ClientInput;
		const created = createClient(input);
		logAudit({
			entity: "Client",
			recordId: created.id,
			action: "Created",
			userId,
		});
		toast.success("Client saved");
		const hits = conflictLines(runConflictCheck(created));
		router.push(
			hits.length > 0
				? `/clients/${created.id}?dialog=clients-conflict-check`
				: `/clients/${created.id}`,
		);
	};

	const cancel = () => {
		if (client) onDone?.();
		else router.push("/clients");
	};

	const heading = client ? clientFullName(client) : "New Client";
	const errorRefs: FieldErrorRef[] = errors.map((e) => ({
		field: e.testId,
		label: e.label,
	}));

	return (
		<>
			<FormPage
				breadcrumbs={[
					{ label: "Clients", href: "/clients" },
					client
						? { label: heading, href: `/clients/${client.id}` }
						: { label: heading },
				]}
				errors={errorRefs}
				onCancel={cancel}
				onSubmit={submit}
				slug={client ? "clients-detail" : "clients-new"}
				title={client ? `Edit ${heading}` : heading}
			>
				<FormSection title="Identity">
					<FieldSpan span={2}>
						<DatePicker
							data-testid="input-client-intake-date"
							label="Intake Date"
							onChange={(d) => set("IntakeDate", d ? d.toString() : "")}
							value={v.IntakeDate ? parseDate(v.IntakeDate) : null}
						/>
					</FieldSpan>
					<FieldSpan span={2}>
						<TextField
							data-testid="input-client-first-name"
							label="First Name"
							maxLength={30}
							onChange={(x) => set("FirstName", x)}
							value={v.FirstName}
						/>
					</FieldSpan>
					<FieldSpan span={2}>
						<TextField
							data-testid="input-client-last-name"
							description={
								v.ynBusiness ? "Enter the business name here." : undefined
							}
							isInvalid={invalid("input-client-last-name")}
							isRequired
							label="Last Name"
							maxLength={75}
							onChange={(x) => set("Lastname", x)}
							value={v.Lastname}
						/>
					</FieldSpan>
					<FieldSpan span={2}>
						<Checkbox
							data-testid="input-client-business"
							isSelected={v.ynBusiness}
							onChange={(x) => set("ynBusiness", x)}
						>
							Business
						</Checkbox>
					</FieldSpan>
					<FieldSpan span={2}>
						<DatePicker
							data-testid="input-client-birthday"
							error={message("input-client-birthday")}
							label="Birthday"
							onChange={(d) => set("Birthday", d ? d.toString() : "")}
							value={v.Birthday ? parseDate(v.Birthday) : null}
						/>
					</FieldSpan>
					<FieldSpan span={2}>
						<TextField
							data-testid="input-client-drivers-licence"
							label="Driver's Licence"
							maxLength={20}
							onChange={(x) => set("DriversLicence", x)}
							value={v.DriversLicence}
						/>
					</FieldSpan>
					<FieldSpan span={2}>
						<Pick
							label="Licence Type"
							onChange={(x) => set("fkLicenceTypeID", x)}
							options={options.licenceTypes}
							testId="select-client-licence-type"
							value={v.fkLicenceTypeID}
						/>
					</FieldSpan>
					<FieldSpan span={2}>
						<Pick
							label="Gender"
							onChange={(x) => set("fkGenderID", x)}
							options={options.genders}
							testId="select-client-gender"
							value={v.fkGenderID}
						/>
					</FieldSpan>
					<FieldSpan span={2}>
						<TextField
							data-testid="input-client-occupation"
							label="Occupation"
							maxLength={200}
							onChange={(x) => set("Occupation", x)}
							value={v.Occupation}
						/>
					</FieldSpan>
				</FormSection>

				<FormSection title="Contact">
					<FieldSpan span={6}>
						<TextField
							data-testid="input-client-address"
							label="Address"
							maxLength={75}
							onChange={(x) => set("Address", x)}
							value={v.Address}
						/>
					</FieldSpan>
					<FieldSpan span={2}>
						<TextField
							data-testid="input-client-city"
							label="City"
							maxLength={20}
							onChange={(x) => set("City", x)}
							value={v.City}
						/>
					</FieldSpan>
					<FieldSpan span={2}>
						<TextField
							data-testid="input-client-province"
							label="Province"
							maxLength={6}
							onChange={(x) => set("Prov", x)}
							value={v.Prov}
						/>
					</FieldSpan>
					<FieldSpan span={2}>
						<TextField
							data-testid="input-client-postal"
							error={message("input-client-postal")}
							label="Postal Code"
							maxLength={8}
							onChange={(x) => set("Postal", x)}
							value={v.Postal}
						/>
					</FieldSpan>
					<FieldSpan span={2}>
						<TextField
							data-testid="input-client-home-phone"
							label="Home Phone"
							maxLength={20}
							onChange={(x) => set("homephone", x)}
							type="tel"
							value={v.homephone}
						/>
					</FieldSpan>
					<FieldSpan span={2}>
						<TextField
							data-testid="input-client-business-phone"
							label="Business Phone"
							onChange={(x) => set("businessphone", x)}
							type="tel"
							value={v.businessphone}
						/>
					</FieldSpan>
					<FieldSpan span={2}>
						<TextField
							data-testid="input-client-ext"
							label="Ext"
							maxLength={10}
							onChange={(x) => set("Ext", x)}
							value={v.Ext}
						/>
					</FieldSpan>
					<FieldSpan span={2}>
						<TextField
							data-testid="input-client-cell"
							label="Cell"
							onChange={(x) => set("Cell", x)}
							type="tel"
							value={v.Cell}
						/>
					</FieldSpan>
					<FieldSpan span={2}>
						<TextField
							data-testid="input-client-fax"
							label="Fax"
							onChange={(x) => set("Fax", x)}
							type="tel"
							value={v.Fax}
						/>
					</FieldSpan>
					<FieldSpan span={2}>
						<TextField
							data-testid="input-client-email"
							error={message("input-client-email")}
							label="Email"
							maxLength={75}
							onChange={(x) => set("Email", x)}
							type="email"
							value={v.Email}
						/>
					</FieldSpan>
					<FieldSpan span={3}>
						<Pick
							label="Contact Method"
							onChange={(x) => set("fkContactMethod", x)}
							options={options.contactMethods}
							testId="select-client-contact-method"
							value={v.fkContactMethod}
						/>
					</FieldSpan>
					<FieldSpan span={3}>
						<TextField
							data-testid="input-client-alt-billing"
							label="Alternate Billing"
							multiline
							onChange={(x) => set("AltBilling", x)}
							value={v.AltBilling}
						/>
					</FieldSpan>
					{isDiscrete ? (
						<FieldSpan span={6}>
							<Banner data-testid="banner-clients-discrete" tone="warning">
								{msg("MSG_CLI_W01")}
							</Banner>
						</FieldSpan>
					) : null}
					<FieldSpan span={6}>
						<TextField
							data-testid="input-client-notes"
							label="Notes"
							multiline
							onChange={(x) => set("Notes", x)}
							value={v.Notes}
						/>
					</FieldSpan>
				</FormSection>

				<FormSection title="Authorized Person">
					<FieldSpan span={3}>
						<TextField
							data-testid="input-client-authorized-person"
							label="Authorized Person"
							maxLength={50}
							onChange={(x) => set("CVORNumber", x)}
							value={v.CVORNumber}
						/>
					</FieldSpan>
					<FieldSpan span={3}>
						<TextField
							data-testid="input-client-authorized-relationship"
							label="Relationship"
							maxLength={50}
							onChange={(x) => set("AuthorizedRelationship", x)}
							value={v.AuthorizedRelationship}
						/>
					</FieldSpan>
					<FieldSpan span={3}>
						<TextField
							data-testid="input-client-authorized-phone"
							label="Authorized Phone"
							onChange={(x) => set("AuthorizedPhone", x)}
							type="tel"
							value={v.AuthorizedPhone}
						/>
					</FieldSpan>
					<FieldSpan span={3}>
						<TextField
							data-testid="input-client-authorized-email"
							error={message("input-client-authorized-email")}
							label="Authorized Email"
							onChange={(x) => set("AuthorizedEmail", x)}
							type="email"
							value={v.AuthorizedEmail}
						/>
					</FieldSpan>
				</FormSection>

				<FormSection title="Classification">
					<FieldSpan span={2}>
						<Pick
							label="Source"
							onChange={(x) => set("fkSourceID", x)}
							options={options.sources}
							testId="select-client-source"
							value={v.fkSourceID}
						/>
					</FieldSpan>
					<FieldSpan span={2}>
						<Pick
							label="Court Language"
							onChange={(x) => set("fkLanguageID", x)}
							options={options.languages}
							testId="select-client-court-language"
							value={v.fkLanguageID}
						/>
					</FieldSpan>
					<FieldSpan span={2}>
						<Pick
							label="Referring Company"
							onChange={(x) => set("fkCompanyID", x)}
							options={options.agentCompanies}
							testId="select-client-referring-company"
							value={v.fkCompanyID}
						/>
					</FieldSpan>
					<FieldSpan span={3}>
						<Pick
							label="Billing Company"
							onChange={(x) => set("kBillingCompanyID", x)}
							options={options.billingCompanies}
							testId="select-client-billing-company"
							value={v.kBillingCompanyID}
						/>
					</FieldSpan>
				</FormSection>

				<FormSection title="Picture">
					<FieldSpan span={6}>
						<FileField
							acceptedFileTypes={["image/png", "image/jpeg"]}
							data-testid="input-client-picture"
							description={
								client?.ClientImageFile
									? `Current file: ${client.ClientImageFile}`
									: undefined
							}
							error={fileError}
							label="Client Licence/Picture"
							onChange={(f) => {
								setFile(f);
								setFileError(undefined);
							}}
							value={file}
						/>
						{client?.ClientImageFile ? (
							<div className="mt-3">
								<Button
									data-testid="clients-detail-btn-remove-picture"
									onPress={() => setRemoving(true)}
									size="sm"
									variant="ghost"
								>
									Remove Picture
								</Button>
							</div>
						) : null}
					</FieldSpan>
				</FormSection>
			</FormPage>

			<ReasonDialog
				confirmLabel="Remove Picture"
				isOpen={removing}
				onConfirm={(reason) => {
					if (!client) return false;
					updateClient(client.id, { ClientImageFile: undefined });
					logAudit({
						entity: "Client",
						recordId: client.id,
						action: "Updated",
						field: "ClientImageFile",
						oldValue: client.ClientImageFile,
						reason,
						userId: session?.id ?? "",
					});
					toast.success("Picture removed");
				}}
				onOpenChange={setRemoving}
				slug="clients-image-remove"
				title="Remove Picture"
			/>
		</>
	);
}
