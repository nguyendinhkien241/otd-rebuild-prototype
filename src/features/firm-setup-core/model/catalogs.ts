"use client";

import {
	type Agent,
	createAgent,
	getAgent,
	updateAgent,
	useAgents,
} from "@/entities/agent";
import {
	type AgentCompany,
	createAgentCompany,
	getAgentCompany,
	updateAgentCompany,
	useAgentCompanies,
} from "@/entities/agent-company";
import {
	type AgentStatus,
	createAgentStatus,
	getAgentStatus,
	updateAgentStatus,
	useAgentStatuses,
} from "@/entities/agent-status";
import {
	type AppealGrounds,
	createAppealGrounds,
	getAppealGrounds,
	updateAppealGrounds,
	useAppealGrounds,
} from "@/entities/appeal-grounds";
import {
	type AppealOther,
	createAppealOther,
	getAppealOther,
	updateAppealOther,
	useAppealOthers,
} from "@/entities/appeal-other";
import {
	type AppealRelief,
	createAppealRelief,
	getAppealRelief,
	updateAppealRelief,
	useAppealReliefs,
} from "@/entities/appeal-relief";
import {
	type BillingCompany,
	createBillingCompany,
	getBillingCompany,
	updateBillingCompany,
	useBillingCompanies,
} from "@/entities/billing-company";
import {
	type ClientInstruction,
	createClientInstruction,
	getClientInstruction,
	updateClientInstruction,
	useClientInstructions,
} from "@/entities/client-instruction";
import {
	type ContactMethod,
	ContactMethodSystemCodeLabels,
	createContactMethod,
	getContactMethod,
	updateContactMethod,
	useContactMethods,
} from "@/entities/contact-method";
import {
	type Court,
	CourtDefaultFilingFormLabels,
	CourtTemplateCodeLabels,
	createCourt,
	getCourt,
	updateCourt,
	useCourts,
} from "@/entities/court";
import {
	createDisposition,
	type Disposition,
	DispositionSystemCodeLabels,
	getDisposition,
	updateDisposition,
	useDispositions,
} from "@/entities/disposition";
import {
	createDocumentType,
	type DocumentType,
	DocumentTypeSystemCodeLabels,
	getDocumentType,
	updateDocumentType,
	useDocumentTypes,
} from "@/entities/document-type";
import {
	createGender,
	type Gender,
	GenderSystemCodeLabels,
	getGender,
	updateGender,
	useGenders,
} from "@/entities/gender";
import {
	createIcon,
	getIcon,
	type Icon,
	updateIcon,
	useIcons,
} from "@/entities/icon";
import {
	createInterpreteur,
	getInterpreteur,
	type Interpreteur,
	updateInterpreteur,
	useInterpreteurs,
} from "@/entities/interpreteur";
import {
	createLicenceType,
	getLicenceType,
	type LicenceType,
	updateLicenceType,
	useLicenceTypes,
} from "@/entities/licence-type";
import {
	createMotionReason,
	getMotionReason,
	type MotionReason,
	updateMotionReason,
	useMotionReasons,
} from "@/entities/motion-reason";
import {
	createOffenseSection,
	getOffenseSection,
	type OffenseSection,
	OffenseSectionFieldGroupCodeLabels,
	updateOffenseSection,
	useOffenseSections,
} from "@/entities/offense-section";
import {
	createOffenseSectionAct,
	getOffenseSectionAct,
	type OffenseSectionAct,
	updateOffenseSectionAct,
	useOffenseSectionActs,
} from "@/entities/offense-section-act";
import {
	createOffenseWording,
	getOffenseWording,
	type OffenseWording,
	updateOffenseWording,
	useOffenseWordings,
} from "@/entities/offense-wording";
import {
	createOfficer,
	getOfficer,
	type Officer,
	updateOfficer,
	useOfficers,
} from "@/entities/officer";
import {
	createProbation,
	getProbation,
	type Probation,
	updateProbation,
	useProbations,
} from "@/entities/probation";
import {
	createProsecutor,
	getProsecutor,
	type Prosecutor,
	updateProsecutor,
	useProsecutors,
} from "@/entities/prosecutor";
import {
	createReopenReason,
	getReopenReason,
	type ReopenReason,
	updateReopenReason,
	useReopenReasons,
} from "@/entities/reopen-reason";
import {
	createSource,
	getSource,
	type Source,
	SourceSystemCodeLabels,
	updateSource,
	useSources,
} from "@/entities/source";
import {
	createTicketType,
	getTicketType,
	type TicketType,
	TicketTypeSystemCodeLabels,
	updateTicketType,
	useTicketTypes,
} from "@/entities/ticket-type";
import type { SelectOption } from "@/shared/ui";

export const NONE_OPTION = "__none";

/** Lists the field options and the cells of the catalogs look names up in. */
export interface CatalogLookups {
	icons: Icon[];
	acts: OffenseSectionAct[];
	sections: OffenseSection[];
	companies: AgentCompany[];
	statuses: AgentStatus[];
	agents: Agent[];
}

export function useCatalogLookups(): CatalogLookups {
	return {
		icons: useIcons(),
		acts: useOffenseSectionActs(),
		sections: useOffenseSections(),
		companies: useAgentCompanies(),
		statuses: useAgentStatuses(),
		agents: useAgents(),
	};
}

/** What a field's options may depend on: the row being edited and its current value (F5, BR-FIRM-06). */
export interface OptionContext {
	id?: string;
	current?: string;
}

/** F5: live items, plus the one the record already points at (marked "(inactive)" when it is not live). */
export function liveOptions<T extends { id: string }>(
	list: readonly T[],
	current: string | undefined,
	isLive: (t: T) => boolean,
	label: (t: T) => string,
): SelectOption[] {
	return list
		.filter((t) => isLive(t) || t.id === current)
		.map((t) => ({
			id: t.id,
			label: isLive(t) ? label(t) : `${label(t)} (inactive)`,
		}));
}

interface FieldBase {
	/** Key of the row. */
	key: string;
	label: string;
	span: 2 | 3 | 4 | 6;
	/** Last part of the test id: `input-catalog-item-<testid>` (`select-` for a Select). */
	testid: string;
	required?: boolean;
	/** Court form group (`FormSection` title); fields without one go in the first group. */
	section?: string;
}

export type CatalogField = FieldBase &
	(
		| {
				kind: "text";
				multiline?: boolean;
				rows?: number;
				maxLength?: number;
				input?: "tel" | "email";
				/** Checked on Save: Canadian postal code, 10-digit phone, email. Postal and phone are tidied. */
				format?: "postal" | "phone" | "email";
				defaultValue?: string;
				/** The field is left out while this returns true (Agent: "Company" text when a company is chosen). */
				hideIf?: (draft: Record<string, unknown>) => boolean;
		  }
		| {
				kind: "number";
				money?: boolean;
				/** Allowed range: min, max and the index of the range text of MSG_FIRM_E14. */
				range?: readonly [min: number, max: number, rangeIndex: number];
		  }
		| {
				kind: "select";
				options: (l: CatalogLookups, ctx: OptionContext) => SelectOption[];
				/** Adds a "None" option and lets the field stay empty. */
				none?: boolean;
				defaultValue?: string;
		  }
		| {
				kind: "combo";
				options: (l: CatalogLookups, ctx: OptionContext) => SelectOption[];
		  }
		| { kind: "check"; defaultValue?: boolean }
	);

export interface CatalogColumn<T> {
	id: string;
	name: string;
	width?: number;
	mono?: boolean;
	value: (row: T, l: CatalogLookups) => string;
}

/** One catalog of REQ-FIRM-08 (plan table "Bảng cấu hình danh mục"). */
export interface CatalogDef {
	slug: string;
	title: string;
	singular: string;
	/** AuditEntry.EntityName. */
	entityName: string;
	/** Hook of the entity slice; the page calls it for the catalog on screen. */
	useRows: () => CatalogRow[];
	get: (id: string) => CatalogRow | undefined;
	create: (input: Record<string, unknown>) => CatalogRow;
	update: (id: string, patch: Record<string, unknown>) => unknown;
	/** The name of a row (title of the dialogs, duplicate check). */
	nameOf: (row: CatalogRow) => string;
	/** Text that makes a duplicate (default `nameOf`); Officer: badge and division. */
	duplicateKey?: (row: CatalogRow) => string;
	columns: CatalogColumn<CatalogRow>[];
	fields: CatalogField[];
	/** "ynIsActive": Active box. "ynRetired": Retired box (Officer). "none": state comes from elsewhere (Agent). */
	active: "ynIsActive" | "ynRetired" | "none";
	/** Is the row live? Default from `active`. Agent: its status counts as active. */
	isActive?: (row: CatalogRow, l: CatalogLookups) => boolean;
	/** Labels of the system codes, when the entity has them. */
	systemCodeLabels?: Record<string, string>;
	/** BR-FIRM-23: every create and edit is audited, not only deactivate and delete (Billing Company). */
	fullAudit?: boolean;
	/** Values a new row starts with besides the fields (`ynDeleted`, `ynIsActive`...). */
	newRow: Record<string, unknown>;
}

export type CatalogRow = { id: string } & Record<string, unknown>;

interface Def<T extends { id: string }> {
	slug: string;
	title: string;
	singular: string;
	entityName: string;
	useRows: () => T[];
	get: (id: string) => T | undefined;
	create: (input: never) => T;
	update: (id: string, patch: never) => unknown;
	nameOf: (row: T) => string;
	duplicateKey?: (row: T) => string;
	columns: CatalogColumn<T>[];
	fields: (CatalogField & { key: keyof T & string })[];
	active: CatalogDef["active"];
	isActive?: (row: T, l: CatalogLookups) => boolean;
	systemCodeLabels?: Record<string, string>;
	fullAudit?: boolean;
	newRow: Partial<T>;
}

/** The typed definitions are stored as `CatalogDef` (rows as records): one cast, here. */
function def<T extends { id: string }>(d: Def<T>): CatalogDef {
	return d as unknown as CatalogDef;
}

const live = { ynIsActive: true, ynDeleted: false };
const str = (v: unknown) => (typeof v === "string" ? v : "");

const nameField = (
	key: string,
	label: string,
	extra: { multiline?: boolean; span?: 2 | 3 | 4 | 6 } = {},
) => ({
	key,
	label,
	kind: "text" as const,
	span: extra.span ?? (6 as const),
	testid: "name",
	required: true,
	multiline: extra.multiline,
});

const systemCodeColumn = <T extends { SystemCode?: string }>(
	labels: Record<string, string>,
): CatalogColumn<T> => ({
	id: "system-code",
	name: "System Code",
	width: 176,
	value: (r) => (r.SystemCode ? (labels[r.SystemCode] ?? r.SystemCode) : ""),
});

const text = <T>(
	key: keyof T & string,
	label: string,
	testid: string,
	span: 2 | 3 | 4 | 6,
	extra: Partial<Extract<CatalogField, { kind: "text" }>> = {},
): CatalogField & { key: keyof T & string } =>
	({
		key,
		label,
		testid,
		span,
		kind: "text",
		...extra,
	}) as CatalogField & { key: keyof T & string };

const courtText = (
	key: keyof Court & string,
	label: string,
	testid: string,
	span: 2 | 3 | 4 | 6,
	section: string,
	extra: Partial<Extract<CatalogField, { kind: "text" }>> = {},
) => text<Court>(key, label, testid, span, { section, ...extra });

/** Part 1 and Part 3 blocks of a court share one shape. */
function partFields(n: 1 | 3, section: string) {
	const p = `Part${n}`;
	const lbl = `Part ${n}`;
	const id = `part${n}`;
	const k = (s: string) => `${p}${s}` as keyof Court & string;
	return [
		courtText(k("Contact"), `${lbl} Contact`, `${id}-contact`, 3, section),
		courtText(k("Address"), `${lbl} Address`, `${id}-address`, 3, section),
		courtText(k("City"), `${lbl} City`, `${id}-city`, 2, section),
		courtText(k("Province"), `${lbl} Province`, `${id}-province`, 2, section),
		courtText(k("Postal"), `${lbl} Postal Code`, `${id}-postal`, 2, section, {
			format: "postal",
		}),
		courtText(k("Phone"), `${lbl} Phone`, `${id}-phone`, 2, section, {
			input: "tel",
			format: "phone",
		}),
		courtText(k("Fax"), `${lbl} Fax`, `${id}-fax`, 2, section, {
			input: "tel",
			format: "phone",
		}),
		courtText(k("Email"), `${lbl} Email`, `${id}-email`, 2, section, {
			input: "email",
			format: "email",
		}),
	];
}

const lookupName = <T extends { id: string }>(
	list: readonly T[],
	id: string | undefined,
	pick: (t: T) => string,
): string => {
	const t = id ? list.find((x) => x.id === id) : undefined;
	return t ? pick(t) : "";
};

const simple = <T extends { id: string }>(
	d: Omit<Def<T>, "fields" | "columns" | "active" | "newRow" | "nameOf"> & {
		nameKey: keyof T & string;
		label: string;
		columnName?: string;
		newRow?: Partial<T>;
	},
): CatalogDef => {
	const { nameKey, label, columnName, newRow, ...rest } = d;
	return def<T>({
		...rest,
		nameOf: (r) => str(r[nameKey]),
		columns: [
			{ id: "name", name: columnName ?? label, value: (r) => str(r[nameKey]) },
		],
		fields: [
			nameField(nameKey, label) as CatalogField & { key: keyof T & string },
		],
		active: "ynIsActive",
		newRow: newRow ?? ({ ...live } as unknown as Partial<T>),
	});
};

/** The 26 catalogs in the order of the "Catalog" picker. */
export const CATALOGS: CatalogDef[] = [
	def<Court>({
		slug: "court",
		title: "Courts",
		singular: "Court",
		entityName: "Court",
		useRows: useCourts,
		get: getCourt,
		create: createCourt,
		update: updateCourt,
		nameOf: (r) => r.CourtName,
		columns: [
			{ id: "court-name", name: "Court Name", value: (r) => r.CourtName },
			{ id: "city", name: "City", width: 176, value: (r) => r.City },
			{
				id: "icon",
				name: "ICON",
				width: 120,
				value: (r, l) => lookupName(l.icons, r.fkIconID, (i) => i.ICON),
			},
			{ id: "fax", name: "Fax", width: 144, value: (r) => r.Fax ?? "" },
			{
				id: "template",
				name: "Template",
				width: 128,
				value: (r) =>
					r.TemplateCode ? CourtTemplateCodeLabels[r.TemplateCode] : "",
			},
		],
		fields: [
			text<Court>("CourtName", "Court Name", "name", 4, {
				section: "Court",
				required: true,
			}),
			{
				key: "fkIconID",
				label: "ICON",
				kind: "select",
				span: 2,
				testid: "icon",
				required: true,
				section: "Court",
				options: (l, ctx) =>
					liveOptions(
						l.icons,
						ctx.current,
						(i) => i.ynIsActive && !i.ynDeleted,
						(i) => i.ICON,
					),
			},
			courtText("Address1", "Address 1", "address1", 3, "Court", {
				required: true,
			}),
			courtText("Address2", "Address 2", "address2", 3, "Court"),
			courtText("City", "City", "city", 2, "Court", { required: true }),
			courtText("fkProvinceID", "Province", "province", 2, "Court", {
				defaultValue: "ON",
			}),
			courtText("PostalCode", "Postal Code", "postal-code", 2, "Court", {
				format: "postal",
			}),
			courtText("Region", "Region", "region", 2, "Court"),
			courtText("Fax", "Fax", "fax", 2, "Court", {
				input: "tel",
				format: "phone",
			}),
			{
				key: "CourtTravelAmount",
				label: "Court Travel Amount",
				kind: "number",
				span: 2,
				testid: "travel-amount",
				section: "Court",
				money: true,
				range: [0, Number.POSITIVE_INFINITY, 5],
			},
			courtText("FineWebsite", "Fine Website", "fine-website", 4, "Court"),
			{
				key: "TemplateCode",
				label: "Template",
				kind: "select",
				span: 2,
				testid: "template",
				section: "Court",
				none: true,
				options: () =>
					Object.entries(CourtTemplateCodeLabels).map(([id, label]) => ({
						id,
						label,
					})),
			},
			{
				key: "DefaultFilingForm",
				label: "Default Filing Form",
				kind: "select",
				span: 2,
				testid: "filing-form",
				section: "Court",
				none: true,
				options: () =>
					Object.entries(CourtDefaultFilingFormLabels).map(([id, label]) => ({
						id,
						label,
					})),
			},
			courtText(
				"AppealAddress1",
				"Appeal Address 1",
				"appeal-address1",
				3,
				"Appeal address",
			),
			courtText(
				"AppealAddress2",
				"Appeal Address 2",
				"appeal-address2",
				3,
				"Appeal address",
			),
			courtText(
				"AppealCity",
				"Appeal City",
				"appeal-city",
				2,
				"Appeal address",
			),
			courtText(
				"AppealfkProvinceID",
				"Appeal Province",
				"appeal-province",
				2,
				"Appeal address",
				{ defaultValue: "ON" },
			),
			courtText(
				"AppealPostalCode",
				"Appeal Postal Code",
				"appeal-postal-code",
				2,
				"Appeal address",
				{ format: "postal" },
			),
			courtText("MTOContact", "MTO Contact", "mto-contact", 3, "MTO"),
			courtText("MTOPhone", "MTO Phone", "mto-phone", 3, "MTO", {
				input: "tel",
				format: "phone",
			}),
			courtText("MTOFax", "MTO Fax", "mto-fax", 3, "MTO", {
				input: "tel",
				format: "phone",
			}),
			courtText("MTOEmail", "MTO Email", "mto-email", 3, "MTO", {
				input: "email",
				format: "email",
			}),
			...partFields(1, "Part 1"),
			...partFields(3, "Part 3"),
		],
		active: "ynIsActive",
		newRow: { ...live },
	}),
	simple<Icon>({
		slug: "icon",
		title: "Icons",
		singular: "Icon",
		entityName: "Icon",
		useRows: useIcons,
		get: getIcon,
		create: createIcon,
		update: updateIcon,
		nameKey: "ICON",
		label: "ICON",
	}),
	def<Officer>({
		slug: "officer",
		title: "Officers",
		singular: "Officer",
		entityName: "Officer",
		useRows: useOfficers,
		get: getOfficer,
		create: createOfficer,
		update: updateOfficer,
		nameOf: (r) => `${r.LastName}${r.FirstName ? `, ${r.FirstName}` : ""}`,
		// BR-FIRM-07: an officer is a duplicate on the same badge and division number together
		duplicateKey: (r) => `${r.BadgeNumber}|${r.DivisionNumber ?? ""}`,
		columns: [
			{
				id: "name",
				name: "Name",
				value: (r) => `${r.LastName}${r.FirstName ? `, ${r.FirstName}` : ""}`,
			},
			{
				id: "badge",
				name: "Badge #",
				width: 144,
				mono: true,
				value: (r) => r.BadgeNumber,
			},
			{
				id: "division",
				name: "Division #",
				width: 144,
				value: (r) => r.DivisionNumber ?? "",
			},
		],
		fields: [
			text<Officer>("FirstName", "First Name", "first-name", 3),
			text<Officer>("LastName", "Last Name", "last-name", 3, {
				required: true,
			}),
			text<Officer>("BadgeNumber", "Badge #", "badge-number", 2, {
				required: true,
			}),
			text<Officer>("DivisionNumber", "Division #", "division-number", 2),
			text<Officer>("iconnumber", "ICON Number", "icon-number", 2),
			text<Officer>("comments", "Comments", "comments", 6, {
				multiline: true,
				rows: 3,
			}),
		],
		active: "ynRetired",
		newRow: { ynRetired: false, ynDeleted: false },
	}),
	simple<Prosecutor>({
		slug: "prosecutor",
		title: "Prosecutors",
		singular: "Prosecutor",
		entityName: "Prosecutor",
		useRows: useProsecutors,
		get: getProsecutor,
		create: createProsecutor,
		update: updateProsecutor,
		nameKey: "Description",
		label: "Prosecutor",
	}),
	def<Agent>({
		slug: "agent",
		title: "Agents",
		singular: "Agent",
		entityName: "Agent",
		useRows: useAgents,
		get: getAgent,
		create: createAgent,
		update: updateAgent,
		nameOf: (r) => r.Name,
		columns: [
			{ id: "name", name: "Name", value: (r) => r.Name },
			{
				id: "company",
				name: "Company",
				value: (r, l) =>
					lookupName(l.companies, r.fkCompanyID, (c) => c.CompanyName) ||
					(r.Company ?? ""),
			},
			{ id: "cell", name: "Cell", width: 160, value: (r) => r.Cel ?? "" },
			{
				id: "agent-status",
				name: "Agent Status",
				width: 160,
				value: (r, l) =>
					lookupName(l.statuses, r.fkAgentStatusID, (s) => s.Description),
			},
		],
		fields: [
			text<Agent>("Name", "Name", "name", 6, { required: true }),
			text<Agent>("Company", "Company", "company", 3, {
				hideIf: (d) => Boolean(d.fkCompanyID),
			}),
			{
				key: "fkCompanyID",
				label: "Agent Company",
				kind: "combo",
				span: 3,
				testid: "agent-company",
				options: (l, ctx) =>
					liveOptions(
						l.companies,
						ctx.current,
						(c) => c.ynIsActive && !c.ynDeleted,
						(c) => c.CompanyName,
					),
			},
			text<Agent>("FullHomeAddress", "Home Address", "home-address", 6, {
				multiline: true,
				rows: 2,
			}),
			text<Agent>("Cel", "Cell", "cell", 3, { input: "tel" }),
			{
				key: "fkAgentStatusID",
				label: "Agent Status",
				kind: "select",
				span: 3,
				testid: "agent-status",
				options: (l, ctx) =>
					liveOptions(
						l.statuses,
						ctx.current,
						(s) => s.ynIsActive && !s.ynDeleted,
						(s) => s.Description,
					),
			},
		],
		active: "none",
		// BR-FIRM-06: an agent is live while its status counts as an active agent
		isActive: (r, l) =>
			!r.fkAgentStatusID ||
			(l.statuses.find((s) => s.id === r.fkAgentStatusID)?.ynIsAgentActive ??
				true),
		newRow: { ynDeleted: false },
	}),
	def<AgentCompany>({
		slug: "agent-company",
		title: "Agent Companies",
		singular: "Agent Company",
		entityName: "AgentCompany",
		useRows: useAgentCompanies,
		get: getAgentCompany,
		create: createAgentCompany,
		update: updateAgentCompany,
		nameOf: (r) => r.CompanyName,
		columns: [
			{ id: "company-name", name: "Company Name", value: (r) => r.CompanyName },
			{ id: "city", name: "City", width: 176, value: (r) => r.City ?? "" },
			{ id: "email", name: "Email", value: (r) => r.Email ?? "" },
			{ id: "fax", name: "Fax", width: 144, value: (r) => r.Fax ?? "" },
			{
				id: "primary-contact",
				name: "Primary Contact",
				width: 192,
				value: (r, l) =>
					lookupName(l.agents, r.fkPrimaryContact, (a) => a.Name),
			},
		],
		fields: [
			text<AgentCompany>("CompanyName", "Company Name", "name", 6, {
				required: true,
			}),
			text<AgentCompany>("Address", "Address", "address", 3),
			text<AgentCompany>("Address2", "Address 2", "address2", 3),
			text<AgentCompany>("City", "City", "city", 2),
			text<AgentCompany>("Province", "Province", "province", 2),
			text<AgentCompany>("Postal", "Postal Code", "postal", 2, {
				format: "postal",
			}),
			text<AgentCompany>("Email", "Email", "email", 3, {
				input: "email",
				format: "email",
			}),
			text<AgentCompany>("Fax", "Fax", "fax", 3, {
				input: "tel",
				format: "phone",
			}),
			{
				key: "fkPrimaryContact",
				label: "Primary Contact",
				kind: "select",
				span: 6,
				testid: "primary-contact",
				none: true,
				// the agents of this company; empty while the company is being created
				options: (l, ctx) =>
					l.agents
						.filter((a) => !a.ynDeleted && ctx.id && a.fkCompanyID === ctx.id)
						.map((a) => ({ id: a.id, label: a.Name })),
			},
		],
		active: "ynIsActive",
		newRow: { ...live },
	}),
	def<AgentStatus>({
		slug: "agent-status",
		title: "Agent Statuses",
		singular: "Agent Status",
		entityName: "AgentStatus",
		useRows: useAgentStatuses,
		get: getAgentStatus,
		create: createAgentStatus,
		update: updateAgentStatus,
		nameOf: (r) => r.Description,
		columns: [
			{ id: "description", name: "Description", value: (r) => r.Description },
			{
				id: "counts-as-active-agent",
				name: "Counts as Active Agent",
				width: 224,
				value: (r) => (r.ynIsAgentActive ? "Yes" : "No"),
			},
		],
		fields: [
			text<AgentStatus>("Description", "Description", "name", 6, {
				required: true,
			}),
			{
				key: "ynIsAgentActive",
				label: "Counts as Active Agent",
				kind: "check",
				span: 6,
				testid: "counts-as-active",
				defaultValue: true,
			},
		],
		active: "ynIsActive",
		newRow: { ...live },
	}),
	def<BillingCompany>({
		slug: "billing-company",
		title: "Billing Companies",
		singular: "Billing Company",
		entityName: "BillingCompany",
		useRows: useBillingCompanies,
		get: getBillingCompany,
		create: createBillingCompany,
		update: updateBillingCompany,
		nameOf: (r) => r.CompanyName,
		columns: [
			{ id: "company-name", name: "Company Name", value: (r) => r.CompanyName },
			{
				id: "contact-name",
				name: "Contact Name",
				value: (r) => r.ContactName ?? "",
			},
			{ id: "phone", name: "Phone", width: 160, value: (r) => r.Phone ?? "" },
		],
		fields: [
			text<BillingCompany>("CompanyName", "Company Name", "name", 6, {
				required: true,
			}),
			text<BillingCompany>("CompanyAddress", "Address", "address", 6, {
				multiline: true,
				rows: 2,
			}),
			text<BillingCompany>("ContactName", "Contact Name", "contact-name", 3),
			text<BillingCompany>("Phone", "Phone", "phone", 2, {
				input: "tel",
				format: "phone",
			}),
			text<BillingCompany>("Ext", "Ext", "ext", 2),
			text<BillingCompany>("Fax", "Fax", "fax", 2, {
				input: "tel",
				format: "phone",
			}),
			text<BillingCompany>("CVORNumber", "CVOR Number", "cvor-number", 3),
			text<BillingCompany>("Notes", "Notes", "notes", 6, {
				multiline: true,
				rows: 3,
			}),
		],
		active: "ynIsActive",
		fullAudit: true,
		newRow: { ...live },
	}),
	def<OffenseSection>({
		slug: "offense-section",
		title: "Offence Sections",
		singular: "Offence Section",
		entityName: "OffenseSection",
		useRows: useOffenseSections,
		get: getOffenseSection,
		create: createOffenseSection,
		update: updateOffenseSection,
		nameOf: (r) => r.SectionNumber,
		columns: [
			{
				id: "section-number",
				name: "Section Number",
				value: (r) => r.SectionNumber,
			},
			{
				id: "short-form",
				name: "Short Form",
				width: 160,
				value: (r) => r.ShortForm ?? "",
			},
			{
				id: "points",
				name: "Points",
				width: 96,
				value: (r) => (r.Points === undefined ? "" : String(r.Points)),
			},
			{
				id: "cvor-points",
				name: "CVOR Points",
				width: 128,
				value: (r) => (r.CVORPoints === undefined ? "" : String(r.CVORPoints)),
			},
			{
				id: "act",
				name: "Act",
				width: 240,
				value: (r, l) =>
					lookupName(l.acts, r.fkOffenceSectionActID, (a) => a.ActName),
			},
		],
		fields: [
			text<OffenseSection>("SectionNumber", "Section Number", "name", 4, {
				required: true,
			}),
			text<OffenseSection>("ShortForm", "Short Form", "short-form", 2),
			{
				key: "Points",
				label: "Points",
				kind: "number",
				span: 3,
				testid: "points",
				range: [0, 99, 2],
			},
			{
				key: "CVORPoints",
				label: "CVOR Points",
				kind: "number",
				span: 3,
				testid: "cvor-points",
				range: [0, 99, 2],
			},
			{
				key: "fkOffenceSectionActID",
				label: "Act",
				kind: "select",
				span: 3,
				testid: "act",
				options: (l, ctx) =>
					liveOptions(
						l.acts,
						ctx.current,
						(a) => a.ynIsActive && !a.ynDeleted,
						(a) => a.ActName,
					),
			},
			{
				key: "FieldGroupCode",
				label: "Field Group",
				kind: "select",
				span: 3,
				testid: "field-group",
				none: true,
				options: () =>
					Object.entries(OffenseSectionFieldGroupCodeLabels).map(
						([id, label]) => ({ id, label }),
					),
			},
		],
		active: "ynIsActive",
		newRow: { ...live },
	}),
	def<OffenseWording>({
		slug: "offense-wording",
		title: "Offence Wordings",
		singular: "Offence Wording",
		entityName: "OffenseWording",
		useRows: useOffenseWordings,
		get: getOffenseWording,
		create: createOffenseWording,
		update: updateOffenseWording,
		nameOf: (r) => r.Description,
		columns: [
			{
				id: "offence-section",
				name: "Offence Section",
				width: 192,
				value: (r, l) =>
					lookupName(l.sections, r.fkOffenseID, (s) => s.SectionNumber),
			},
			{ id: "description", name: "Description", value: (r) => r.Description },
		],
		fields: [
			{
				key: "fkOffenseID",
				label: "Offence Section",
				kind: "select",
				span: 6,
				testid: "offence-section",
				required: true,
				options: (l, ctx) =>
					liveOptions(
						l.sections,
						ctx.current,
						(s) => s.ynIsActive && !s.ynDeleted,
						(s) => s.SectionNumber,
					),
			},
			{
				...nameField("Description", "Description", { multiline: true }),
				testid: "name",
			} as CatalogField & {
				key: keyof OffenseWording & string;
			},
		],
		active: "ynIsActive",
		newRow: { ...live },
	}),
	simple<OffenseSectionAct>({
		slug: "offense-section-act",
		title: "Offence Acts",
		singular: "Offence Act",
		entityName: "OffenseSectionAct",
		useRows: useOffenseSectionActs,
		get: getOffenseSectionAct,
		create: createOffenseSectionAct,
		update: updateOffenseSectionAct,
		nameKey: "ActName",
		label: "Act Name",
	}),
	coded<Disposition>(
		"disposition",
		"Dispositions",
		"Disposition",
		"Disposition",
		{
			use: useDispositions,
			get: getDisposition,
			create: createDisposition,
			update: updateDisposition,
			nameKey: "Description",
			label: "Description",
			codes: DispositionSystemCodeLabels,
		},
	),
	coded<TicketType>(
		"ticket-type",
		"Ticket Types",
		"Ticket Type",
		"TicketType",
		{
			use: useTicketTypes,
			get: getTicketType,
			create: createTicketType,
			update: updateTicketType,
			nameKey: "Description",
			label: "Description",
			codes: TicketTypeSystemCodeLabels,
		},
	),
	simple<Interpreteur>({
		slug: "interpreteur",
		title: "Interpreter Languages",
		singular: "Interpreter Language",
		entityName: "Interpreteur",
		useRows: useInterpreteurs,
		get: getInterpreteur,
		create: createInterpreteur,
		update: updateInterpreteur,
		nameKey: "Language",
		label: "Language",
	}),
	coded<Source>("source", "Sources", "Source", "Source", {
		use: useSources,
		get: getSource,
		create: createSource,
		update: updateSource,
		nameKey: "Source",
		label: "Source",
		codes: SourceSystemCodeLabels,
	}),
	coded<Gender>("gender", "Genders", "Gender", "Gender", {
		use: useGenders,
		get: getGender,
		create: createGender,
		update: updateGender,
		nameKey: "Gender",
		label: "Gender",
		codes: GenderSystemCodeLabels,
	}),
	simple<LicenceType>({
		slug: "licence-type",
		title: "Licence Types",
		singular: "Licence Type",
		entityName: "LicenceType",
		useRows: useLicenceTypes,
		get: getLicenceType,
		create: createLicenceType,
		update: updateLicenceType,
		nameKey: "Description",
		label: "Description",
	}),
	coded<ContactMethod>(
		"contact-method",
		"Contact Methods",
		"Contact Method",
		"ContactMethod",
		{
			use: useContactMethods,
			get: getContactMethod,
			create: createContactMethod,
			update: updateContactMethod,
			nameKey: "Description",
			label: "Description",
			codes: ContactMethodSystemCodeLabels,
		},
	),
	coded<DocumentType>(
		"document-type",
		"Document Types",
		"Document Type",
		"DocumentType",
		{
			use: useDocumentTypes,
			get: getDocumentType,
			create: createDocumentType,
			update: updateDocumentType,
			nameKey: "DocumentType",
			label: "Document Type",
			codes: DocumentTypeSystemCodeLabels,
		},
	),
	simple<Probation>({
		slug: "probation",
		title: "Probations",
		singular: "Probation",
		entityName: "Probation",
		useRows: useProbations,
		get: getProbation,
		create: createProbation,
		update: updateProbation,
		nameKey: "ProbationDesc",
		label: "Probation",
	}),
	simple<ClientInstruction>({
		slug: "client-instruction",
		title: "Client Instructions",
		singular: "Client Instruction",
		entityName: "ClientInstruction",
		useRows: useClientInstructions,
		get: getClientInstruction,
		create: createClientInstruction,
		update: updateClientInstruction,
		nameKey: "Instruction",
		label: "Instruction",
	}),
	def<MotionReason>({
		slug: "motion-reason",
		title: "Motion Reasons",
		singular: "Motion Reason",
		entityName: "MotionReason",
		useRows: useMotionReasons,
		get: getMotionReason,
		create: createMotionReason,
		update: updateMotionReason,
		nameOf: (r) => r.Reason,
		columns: [
			{ id: "reason", name: "Reason", value: (r) => r.Reason },
			{
				id: "short-form",
				name: "Short Form",
				width: 192,
				value: (r) => r.ShortForm ?? "",
			},
		],
		fields: [
			text<MotionReason>("Reason", "Reason", "name", 4, { required: true }),
			text<MotionReason>("ShortForm", "Short Form", "short-form", 2),
		],
		active: "ynIsActive",
		newRow: { ...live },
	}),
	simple<ReopenReason>({
		slug: "reopen-reason",
		title: "Reopening Reasons",
		singular: "Reopening Reason",
		entityName: "ReopenReason",
		useRows: useReopenReasons,
		get: getReopenReason,
		create: createReopenReason,
		update: updateReopenReason,
		nameKey: "Reason",
		label: "Reason",
	}),
	simple<AppealGrounds>({
		slug: "appeal-grounds",
		title: "Appeal Grounds",
		singular: "Appeal Ground",
		entityName: "AppealGrounds",
		useRows: useAppealGrounds,
		get: getAppealGrounds,
		create: createAppealGrounds,
		update: updateAppealGrounds,
		nameKey: "AppealGrounds",
		label: "Appeal Grounds",
	}),
	simple<AppealOther>({
		slug: "appeal-other",
		title: "Appeal Other Items",
		singular: "Appeal Item",
		entityName: "AppealOther",
		useRows: useAppealOthers,
		get: getAppealOther,
		create: createAppealOther,
		update: updateAppealOther,
		nameKey: "AppealOther",
		label: "Appeal Other",
	}),
	simple<AppealRelief>({
		slug: "appeal-relief",
		title: "Appeal Relief",
		singular: "Appeal Relief Item",
		entityName: "AppealRelief",
		useRows: useAppealReliefs,
		get: getAppealRelief,
		create: createAppealRelief,
		update: updateAppealRelief,
		nameKey: "AppealRelief",
		label: "Appeal Relief",
	}),
];

/** A catalog whose rows may carry a system code (only the label is editable then, BR-FIRM-04). */
function coded<T extends { id: string; SystemCode?: string }>(
	slug: string,
	title: string,
	singular: string,
	entityName: string,
	o: {
		use: () => T[];
		get: (id: string) => T | undefined;
		create: (input: never) => T;
		update: (id: string, patch: never) => unknown;
		nameKey: keyof T & string;
		label: string;
		codes: Record<string, string>;
	},
): CatalogDef {
	return def<T>({
		slug,
		title,
		singular,
		entityName,
		useRows: o.use,
		get: o.get,
		create: o.create,
		update: o.update,
		nameOf: (r) => str(r[o.nameKey]),
		columns: [
			{ id: "name", name: o.label, value: (r) => str(r[o.nameKey]) },
			systemCodeColumn<T>(o.codes),
		],
		fields: [
			nameField(o.nameKey, o.label) as CatalogField & { key: keyof T & string },
		],
		active: "ynIsActive",
		systemCodeLabels: o.codes,
		newRow: { ...live } as unknown as Partial<T>,
	});
}

export function catalogBySlug(slug: string | null | undefined): CatalogDef {
	return CATALOGS.find((c) => c.slug === slug) ?? (CATALOGS[0] as CatalogDef);
}

/** Is the row live (the "Active" tab)? */
export function isCatalogRowActive(
	d: CatalogDef,
	row: CatalogRow,
	l: CatalogLookups,
): boolean {
	if (d.isActive) return d.isActive(row, l);
	if (d.active === "ynRetired") return !row.ynRetired;
	return row.ynIsActive !== false;
}
