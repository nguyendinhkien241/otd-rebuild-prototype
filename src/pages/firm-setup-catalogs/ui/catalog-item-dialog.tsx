"use client";

import { Plus } from "lucide-react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { type ReactNode, useState } from "react";
import {
	createAgentCourt,
	updateAgentCourt,
	useAgentCourts,
} from "@/entities/agent-court";
import { logAudit } from "@/entities/audit-entry";
import { useCourts } from "@/entities/court";
import { useCourtNotes } from "@/entities/court-note";
import { useUsers } from "@/entities/user";
import {
	auditChanges,
	auditCreated,
	auditSoftDeleted,
	auditToggled,
	type CatalogDef,
	type CatalogField,
	type CatalogRow,
	ConfigDialog,
	DuplicateConfirm,
	EMAIL_FORMAT,
	type FieldChange,
	type FieldIssue,
	findDuplicate,
	isCatalogRowActive,
	lifecycleBlock,
	liveOptions,
	NONE_OPTION,
	normalizePhone,
	normalizePostal,
	plainLabel,
	rangeError,
	useCatalogLookups,
	useFieldIssues,
} from "@/features/firm-setup-core";
import { formatDateTime } from "@/shared/lib/format";
import { msg } from "@/shared/lib/messages";
import { useSession } from "@/shared/lib/session";
import { useDialogParam } from "@/shared/lib/use-dialog-param";
import {
	Button,
	CAD,
	Checkbox,
	type Column,
	ComboBox,
	DataTable,
	FieldSpan,
	FormSection,
	MultiSelect,
	NumberField,
	ReadOnlyField,
	Select,
	type SelectOption,
	Tab,
	TabList,
	TabPanel,
	Tabs,
	TextField,
	toast,
} from "@/shared/ui";

const SLUG = "firm-setup-catalog-item";
type Value = string | number | boolean | null | undefined;
type Draft = Record<string, Value>;
type TabId = "details" | "notes" | "companies";

const E31 = msg("MSG_GLOBAL_E31");

const fieldTestId = (f: CatalogField) =>
	`${f.kind === "select" ? "select" : "input"}-catalog-item-${f.testid}`;

/** Add or edit one item of the catalog on screen (REQ-FIRM-08). `?dialog=firm-setup-catalog-item&catalog=<slug>[&id=][&tab=]`. */
export function CatalogItemDialog({ def }: { def: CatalogDef }) {
	const dialog = useDialogParam(SLUG, { clear: ["id", "tab"] });
	const params = useSearchParams();
	if (!dialog.isOpen) return null;
	const id = params?.get("id") ?? undefined;
	const tab = params?.get("tab");
	return (
		<ItemForm
			close={dialog.close}
			def={def}
			initialTab={tab === "notes" || tab === "companies" ? tab : "details"}
			itemId={id}
			key={`${def.slug}-${id ?? "new"}`}
			onOpenChange={dialog.onOpenChange}
		/>
	);
}

function ItemForm({
	def,
	itemId,
	initialTab,
	close,
	onOpenChange,
}: {
	def: CatalogDef;
	itemId: string | undefined;
	initialTab: TabId;
	close: () => void;
	onOpenChange: (open: boolean) => void;
}) {
	const router = useRouter();
	const pathname = usePathname() ?? "";
	const session = useSession();
	const userId = session?.id ?? "";
	const isAdmin = session?.role === "ROLE-ADMIN";
	const l = useCatalogLookups();
	const all = def.useRows();
	const courts = useCourts();
	const agentCourts = useAgentCourts();
	const notes = useCourtNotes();
	const users = useUsers();
	const existing = itemId ? def.get(itemId) : undefined;
	const isCourt = def.slug === "court";
	const isCompany = def.slug === "agent-company";
	const retire = def.active === "ynRetired";

	const [draft, setDraft] = useState<Draft>(() => {
		const d: Draft = {};
		for (const f of def.fields) {
			const v = existing?.[f.key] as Value;
			if (f.kind === "text")
				d[f.key] =
					typeof v === "string" ? v : existing ? "" : (f.defaultValue ?? "");
			else if (f.kind === "number")
				d[f.key] = typeof v === "number" ? v : Number.NaN;
			else if (f.kind === "check")
				d[f.key] = typeof v === "boolean" ? v : (f.defaultValue ?? false);
			else if (f.kind === "select")
				d[f.key] =
					typeof v === "string"
						? v
						: f.none
							? NONE_OPTION
							: (f.defaultValue ?? null);
			else d[f.key] = typeof v === "string" ? v : null;
		}
		return d;
	});
	const [active, setActive] = useState<boolean>(() =>
		existing
			? retire
				? existing.ynRetired === true
				: existing.ynIsActive !== false
			: !retire,
	);
	// the other side of the Court / Agent Company link table (D-FIRM-81)
	const [joins, setJoins] = useState<string[]>(() =>
		!existing
			? []
			: isCourt
				? agentCourts
						.filter((a) => a.fkCourtID === existing.id && !a.ynDeleted)
						.map((a) => a.fkCompanyID)
				: isCompany
					? agentCourts
							.filter((a) => a.fkCompanyID === existing.id && !a.ynDeleted)
							.map((a) => a.fkCourtID)
					: [],
	);
	const [tab, setTab] = useState<TabId>(initialTab);
	// "Add Note" leaves this dialog, so it waits until unsaved changes are saved
	const [initial] = useState(() => JSON.stringify({ draft, active, joins }));
	const dirty = JSON.stringify({ draft, active, joins }) !== initial;
	const [duplicate, setDuplicate] = useState<string | null>(null);
	const [saving, setSaving] = useState(false);
	const issues = useFieldIssues();

	const set = (key: string, value: Value) => {
		setDraft((d) => ({ ...d, [key]: value }));
		issues.clear(key);
	};
	const block = existing
		? lifecycleBlock(def.entityName, existing as never)
		: {};
	const systemLabel =
		existing?.SystemCode && def.systemCodeLabels
			? plainLabel(
					def.systemCodeLabels[String(existing.SystemCode)] ??
						String(existing.SystemCode),
				)
			: undefined;

	const optionsOf = (
		f: Extract<CatalogField, { kind: "select" | "combo" }>,
	) => {
		const list = f.options(l, {
			id: existing?.id,
			current:
				typeof existing?.[f.key] === "string"
					? (existing[f.key] as string)
					: undefined,
		});
		return f.kind === "select" && f.none
			? [{ id: NONE_OPTION, label: "None" }, ...list]
			: list;
	};
	const display = (f: CatalogField, v: Value): Value => {
		if (f.kind === "select" || f.kind === "combo") {
			if (v === NONE_OPTION || v === null || v === undefined || v === "")
				return undefined;
			const list = f.options(l, { id: existing?.id, current: String(v) });
			return list.find((o) => o.id === v)?.label ?? String(v);
		}
		return v;
	};
	const hidden = (f: CatalogField) =>
		f.kind === "text" && f.hideIf ? f.hideIf(draft) : false;

	/** Values of the fields as stored: tidied, empty as undefined. */
	const collect = (): Record<string, unknown> => {
		const out: Record<string, unknown> = {};
		for (const f of def.fields) {
			const v = draft[f.key];
			if (hidden(f)) out[f.key] = undefined;
			else if (f.kind === "text") {
				const s = String(v ?? "").trim();
				out[f.key] =
					f.format === "postal"
						? (normalizePostal(s) ?? s) || undefined
						: f.format === "phone"
							? (normalizePhone(s) ?? s) || undefined
							: s || undefined;
			} else if (f.kind === "number")
				out[f.key] = typeof v === "number" && !Number.isNaN(v) ? v : undefined;
			else if (f.kind === "check") out[f.key] = v === true;
			else
				out[f.key] =
					v === NONE_OPTION || v === null || v === "" ? undefined : v;
		}
		return out;
	};

	const validate = (): Record<string, FieldIssue> => {
		const found: Record<string, FieldIssue> = {};
		for (const f of def.fields) {
			if (hidden(f)) continue;
			const ref = { field: fieldTestId(f), label: f.label };
			const v = draft[f.key];
			if (f.kind === "text") {
				const s = String(v ?? "").trim();
				if (!s) {
					if (f.required) found[f.key] = ref;
				} else if (
					(f.format === "postal" && !normalizePostal(s)) ||
					(f.format === "phone" && !normalizePhone(s)) ||
					(f.format === "email" && !EMAIL_FORMAT.test(s))
				)
					found[f.key] = { ...ref, message: `${f.label} ${E31}` };
			} else if (f.kind === "number") {
				if (typeof v === "number" && !Number.isNaN(v) && f.range) {
					const [min, max, idx] = f.range;
					if (v < min || v > max)
						found[f.key] = { ...ref, message: rangeError(f.label, idx) };
				}
			} else if (
				f.kind === "select" &&
				f.required &&
				(v === null || v === NONE_OPTION || v === "")
			)
				found[f.key] = ref;
		}
		return found;
	};

	const persist = () => {
		setSaving(true);
		const values = collect();
		const activeValues = retire
			? { ynRetired: active }
			: def.active === "ynIsActive"
				? { ynIsActive: active }
				: {};
		let id: string;
		if (existing) {
			id = existing.id;
			def.update(id, { ...values, ...activeValues });
			if (def.fullAudit) {
				const changes: FieldChange[] = def.fields.map((f) => [
					f.label,
					display(f, existing[f.key] as Value),
					display(f, values[f.key] as Value),
				]);
				auditChanges(def.entityName, id, userId, changes);
			}
			const wasActive = retire
				? existing.ynRetired !== true
				: existing.ynIsActive !== false;
			const nowActive = retire ? !active : active;
			if (def.active !== "none" && wasActive !== nowActive)
				auditToggled(def.entityName, id, userId, nowActive);
		} else {
			const created = def.create({ ...def.newRow, ...values, ...activeValues });
			id = created.id;
			if (def.fullAudit) auditCreated(def.entityName, id, userId);
		}
		if (isCourt || isCompany) syncJoins(id);
		toast.success(`${def.singular} saved`);
		close();
	};

	const syncJoins = (id: string) => {
		const rows = agentCourts.filter((a) =>
			isCourt ? a.fkCourtID === id : a.fkCompanyID === id,
		);
		const other = (a: (typeof rows)[number]) =>
			isCourt ? a.fkCompanyID : a.fkCourtID;
		for (const o of joins) {
			if (rows.some((a) => !a.ynDeleted && other(a) === o)) continue;
			createAgentCourt({
				fkCompanyID: isCourt ? o : id,
				fkCourtID: isCourt ? id : o,
				ynDeleted: false,
			});
		}
		for (const a of rows) {
			if (a.ynDeleted || joins.includes(other(a))) continue;
			updateAgentCourt(a.id, { ynDeleted: true });
			logAudit({
				entity: "AgentCourt",
				recordId: a.id,
				action: "Soft-deleted",
				userId,
			});
		}
	};

	const submit = () => {
		const found = validate();
		issues.replace(found);
		if (Object.keys(found).length) return;
		// BR-FIRM-07: same name on another active item: ask before saving
		const values = collect();
		const candidate = {
			...(existing ?? {}),
			...values,
			id: existing?.id ?? "__new",
		} as CatalogRow;
		const key = def.duplicateKey ?? def.nameOf;
		const twin = findDuplicate(
			all as (CatalogRow & { ynDeleted?: boolean })[],
			candidate as CatalogRow & { ynDeleted?: boolean },
			key,
			(r) => isCatalogRowActive(def, r, l),
		);
		if (twin) {
			setDuplicate(def.nameOf(twin));
			return;
		}
		persist();
	};

	const go = (extra: Record<string, string>) =>
		router.replace(
			`${pathname}?${new URLSearchParams({ catalog: "court", dialog: "firm-setup-court-note", court: String(existing?.id ?? ""), ...extra })}`,
		);

	const courtNotes =
		isCourt && existing
			? notes
					.filter((n) => n.fkCourtID === existing.id && !n.ynDeleted)
					.sort((a, b) => b.DateEntered.localeCompare(a.DateEntered))
			: [];
	const noteColumns: Column<(typeof courtNotes)[number]>[] = [
		{
			id: "note",
			name: "Note",
			wrap: true,
			isRowHeader: true,
			render: (n) => n.NoteText,
		},
		{
			id: "entered-by",
			name: "Entered By",
			width: 176,
			render: (n) => users.find((u) => u.id === n.fkUserID)?.FullName ?? "",
		},
		{
			id: "date-entered",
			name: "Date Entered",
			width: 176,
			render: (n) => formatDateTime(n.DateEntered),
		},
	];

	const renderField = (f: CatalogField): ReactNode => {
		if (hidden(f)) return null;
		const issue = issues.props(f.key);
		const testid = fieldTestId(f);
		const v = draft[f.key];
		const body = (() => {
			switch (f.kind) {
				case "text":
					return (
						<TextField
							data-testid={testid}
							{...issue}
							isRequired={f.required}
							label={f.label}
							maxLength={f.maxLength}
							multiline={f.multiline}
							onChange={(x) => set(f.key, x)}
							rows={f.rows}
							type={f.input}
							value={String(v ?? "")}
						/>
					);
				case "number":
					return (
						<NumberField
							data-testid={testid}
							formatOptions={f.money ? CAD : undefined}
							{...issue}
							label={f.label}
							onChange={(x) => set(f.key, x)}
							value={typeof v === "number" ? v : Number.NaN}
						/>
					);
				case "select":
					return (
						<Select
							data-testid={testid}
							{...issue}
							isRequired={f.required}
							label={f.label}
							onChange={(k) => set(f.key, k === null ? null : String(k))}
							options={optionsOf(f)}
							value={typeof v === "string" ? v : null}
						/>
					);
				case "combo":
					return (
						<ComboBox
							data-testid={testid}
							{...issue}
							label={f.label}
							onSelectionChange={(k) =>
								set(f.key, k === null ? null : String(k))
							}
							options={optionsOf(f)}
							selectedKey={typeof v === "string" ? v : null}
						/>
					);
				case "check":
					return (
						<Checkbox
							data-testid={testid}
							isSelected={v === true}
							onChange={(x) => set(f.key, x)}
						>
							{f.label}
						</Checkbox>
					);
			}
		})();
		return (
			<FieldSpan key={f.key} span={f.span}>
				{body}
			</FieldSpan>
		);
	};

	const activeField =
		def.active === "none" ? null : (
			<FieldSpan span={6}>
				<Checkbox
					data-testid="input-catalog-item-active"
					isDisabled={!retire && Boolean(block.deactivate)}
					isSelected={active}
					onChange={setActive}
				>
					{retire ? "Retired" : "Active"}
				</Checkbox>
				{!retire && block.deactivate ? (
					<p className="text-caption text-fg-muted">{block.deactivate}</p>
				) : null}
			</FieldSpan>
		);
	const systemField = systemLabel ? (
		<FieldSpan span={6}>
			<ReadOnlyField label="System Code">{systemLabel}</ReadOnlyField>
		</FieldSpan>
	) : null;

	const companyOptions: SelectOption[] = isCourt
		? liveOptions(
				l.companies,
				undefined,
				(c) => (c.ynIsActive && !c.ynDeleted) || joins.includes(c.id),
				(c) => c.CompanyName,
			)
		: [];
	const courtOptions: SelectOption[] = isCompany
		? liveOptions(
				courts,
				undefined,
				(c) => (c.ynIsActive && !c.ynDeleted) || joins.includes(c.id),
				(c) => c.CourtName,
			)
		: [];
	const joinField = (
		label: string,
		testid: string,
		options: SelectOption[],
	) => (
		<FieldSpan span={6}>
			<MultiSelect
				data-testid={testid}
				label={label}
				onChange={(keys) =>
					setJoins([...(keys as Iterable<unknown>)].map(String))
				}
				options={options}
				value={joins}
			/>
		</FieldSpan>
	);

	// Court form groups, in the order of the fields
	const sections: { title?: string; fields: CatalogField[] }[] = [];
	for (const f of def.fields) {
		const title = f.section;
		const last = sections[sections.length - 1];
		if (last && last.title === title) last.fields.push(f);
		else sections.push({ title, fields: [f] });
	}

	const title = existing
		? `Edit ${def.singular}: ${def.nameOf(existing)}`
		: `New ${def.singular}`;

	return (
		<>
			<ConfigDialog
				errors={issues.summary}
				extraActions={
					isCourt && tab === "notes" ? (
						<Button
							data-testid="firm-setup-catalog-item-btn-add-note"
							disabledReason={
								existing
									? "Save your changes first."
									: "Save the court first to add notes."
							}
							isDisabled={!existing || dirty}
							onPress={() => go({})}
							type="button"
							variant="secondary"
						>
							<Plus
								aria-hidden="true"
								className="-ml-1 size-4"
								strokeWidth={2}
							/>
							Add Note
						</Button>
					) : undefined
				}
				isPending={saving}
				onOpenChange={onOpenChange}
				onSubmit={submit}
				remove={
					existing
						? {
								noun: def.singular,
								name: def.nameOf(existing),
								blocked: block.delete,
								onConfirm: (reason) => {
									def.update(existing.id, { ynDeleted: true });
									auditSoftDeleted(def.entityName, existing.id, userId, reason);
									toast.success(`${def.singular} deleted`);
									close();
								},
							}
						: undefined
				}
				size={isCourt || def.fields.length > 4 ? "lg" : "md"}
				slug={SLUG}
				title={title}
			>
				{isCourt ? (
					<Tabs
						className="min-h-[34rem]"
						data-testid="firm-setup-catalog-item-tabs"
						onSelectionChange={(k) => setTab(String(k) as TabId)}
						selectedKey={tab}
					>
						<TabList aria-label="Court sections">
							<Tab
								data-testid="firm-setup-catalog-item-tab-details"
								id="details"
							>
								Details
							</Tab>
							<Tab data-testid="firm-setup-catalog-item-tab-notes" id="notes">
								Notes
							</Tab>
							<Tab
								data-testid="firm-setup-catalog-item-tab-companies"
								id="companies"
							>
								Available Companies
							</Tab>
						</TabList>
						<TabPanel className="pt-5" id="details">
							{sections.map((s, i) => (
								<FormSection key={s.title ?? "main"} title={s.title}>
									{s.fields.map(renderField)}
									{i === 0 ? (
										<>
											{systemField}
											{activeField}
										</>
									) : null}
								</FormSection>
							))}
						</TabPanel>
						<TabPanel className="pt-5" id="notes">
							{existing ? (
								<DataTable
									aria-label="Notes"
									columns={noteColumns}
									data-testid="tbl-catalog-item-notes"
									empty={
										<p className="text-body text-fg-muted py-6 text-center">
											No notes for this court yet.
										</p>
									}
									getRowId={(n) => n.id}
									onRowAction={isAdmin ? (n) => go({ note: n.id }) : undefined}
									rowActions={
										isAdmin
											? [
													{
														id: "edit",
														label: "Edit",
														"data-testid":
															"firm-setup-catalog-item-btn-edit-note",
														onAction: (n) => go({ note: n.id }),
													},
												]
											: undefined
									}
									rowDataAttrs={(n) => ({
										"data-row": "court-note",
										"data-id": n.id,
									})}
									rows={courtNotes}
								/>
							) : (
								<p className="text-body text-fg-muted py-6">
									Save the court first to add notes.
								</p>
							)}
						</TabPanel>
						<TabPanel className="pt-5" id="companies">
							<FormSection>
								{joinField(
									"Available Companies",
									"select-catalog-item-available-companies",
									companyOptions,
								)}
							</FormSection>
						</TabPanel>
					</Tabs>
				) : (
					<FormSection>
						{def.fields.map(renderField)}
						{isCompany
							? joinField(
									"Available Courts",
									"select-catalog-item-available-courts",
									courtOptions,
								)
							: null}
						{systemField}
						{activeField}
					</FormSection>
				)}
			</ConfigDialog>
			<DuplicateConfirm
				isOpen={duplicate !== null}
				name={duplicate ?? ""}
				onConfirm={persist}
				onOpenChange={(o) => {
					if (!o) setDuplicate(null);
				}}
			/>
		</>
	);
}
