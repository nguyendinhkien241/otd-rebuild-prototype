"use client";

import { Plus } from "lucide-react";
import {
	useParams,
	usePathname,
	useRouter,
	useSearchParams,
} from "next/navigation";
import { useMemo, useState } from "react";
import { logAudit } from "@/entities/audit-entry";
import { useCases } from "@/entities/case";
import { type Client, useClients } from "@/entities/client";
import {
	createConflictCheckWitness,
	useConflictCheckWitnesses,
} from "@/entities/conflict-check-witness";
import { useContactMethods } from "@/entities/contact-method";
import { useTickets } from "@/entities/ticket";
import {
	createWitness,
	removeWitness,
	updateWitness,
	useWitnesses,
	type Witness,
} from "@/entities/witness";
import {
	caseHref,
	caseTicketHref,
	useCaseTickets,
} from "@/features/cases-core";
import { formatDateTime, localDate } from "@/shared/lib/format";
import { msg } from "@/shared/lib/messages";
import { useSession } from "@/shared/lib/session";
import {
	Badge,
	Button,
	type Column,
	ConfirmDialog,
	DataTable,
	EmptyState,
	FieldSpan,
	FormFooter,
	FormSection,
	PageBody,
	PageHeader,
	TextField,
	toast,
} from "@/shared/ui";

interface Draft {
	firstName: string;
	lastname: string;
	address: string;
	city: string;
	prov: string;
	postal: string;
	homephone: string;
	businessphone: string;
	ext: string;
	cell: string;
	fax: string;
	email: string;
	licence: string;
	notes: string;
}

const EMPTY: Draft = {
	firstName: "",
	lastname: "",
	address: "",
	city: "",
	prov: "",
	postal: "",
	homephone: "",
	businessphone: "",
	ext: "",
	cell: "",
	fax: "",
	email: "",
	licence: "",
	notes: "",
};

const toDraft = (w: Witness): Draft => ({
	firstName: w.FirstName ?? "",
	lastname: w.Lastname ?? "",
	address: w.Address ?? "",
	city: w.City ?? "",
	prov: w.Prov ?? "",
	postal: w.Postal ?? "",
	homephone: w.homephone ?? "",
	businessphone: w.businessphone ?? "",
	ext: w.Ext ?? "",
	cell: w.Cell ?? "",
	fax: w.Fax ?? "",
	email: w.Email ?? "",
	licence: w.DriversLicence ?? "",
	notes: w.Notes ?? "",
});

const blank = (s: string) => (s.trim() ? s.trim() : undefined);

const toFields = (d: Draft) => ({
	FirstName: blank(d.firstName),
	Lastname: blank(d.lastname),
	Address: blank(d.address),
	City: blank(d.city),
	Prov: blank(d.prov),
	Postal: blank(d.postal),
	homephone: blank(d.homephone),
	businessphone: blank(d.businessphone),
	Ext: blank(d.ext),
	Cell: blank(d.cell),
	Fax: blank(d.fax),
	Email: blank(d.email),
	DriversLicence: blank(d.licence),
	Notes: blank(d.notes),
});

const has = (haystack: string | undefined, needle: string | undefined) =>
	Boolean(
		haystack && needle && haystack.toLowerCase().includes(needle.toLowerCase()),
	);

/** BR-CASE-22, 23: clients (deleted ones too) that look like the witness: same name, or one shared contact detail.
 *  Partial matches, case ignored, empty witness fields skipped. */
function conflictLines(
	w: Witness,
	clients: Client[],
	potsOf: (clientId: string) => string[],
	isDiscrete: (c: Client) => boolean,
): string[] | "not-enough" {
	const last = w.Lastname?.trim();
	const first = w.FirstName?.trim();
	const contact: [keyof Client, string | undefined][] = [
		["Address", w.Address],
		["homephone", w.homephone],
		["Cell", w.Cell],
		["Email", w.Email],
		["DriversLicence", w.DriversLicence],
	];
	if (!last && !first && contact.every(([, v]) => !v?.trim()))
		return "not-enough";
	const out: string[] = [];
	for (const c of clients) {
		const nameMatch =
			Boolean(last || first) &&
			(!last || has(c.Lastname, last)) &&
			(!first || has(c.FirstName, first));
		const contactMatch = contact.some(
			([k, v]) => v?.trim() && has(c[k] as string | undefined, v.trim()),
		);
		if (!nameMatch && !contactMatch) continue;
		const pots = potsOf(c.id);
		out.push(
			`${c.Lastname}, ${c.FirstName ?? ""} (client) POT ${pots.join(", ")}${c.ynDeleted ? " (Deleted)" : ""}${isDiscrete(c) ? " DISCRETE" : ""}`,
		);
	}
	return out;
}

function WitnessForm({
	caseId,
	ticketId,
	witness,
	onSelect,
}: {
	caseId: string;
	ticketId: string;
	witness: Witness | null;
	onSelect: (id: string | null) => void;
}) {
	const userId = useSession()?.id ?? "";
	const clients = useClients();
	const tickets = useTickets();
	const methods = useContactMethods();
	const [draft, setDraft] = useState<Draft>(() =>
		witness ? toDraft(witness) : EMPTY,
	);
	const [deleting, setDeleting] = useState(false);
	const set = (k: keyof Draft) => (v: string) =>
		setDraft((d) => ({ ...d, [k]: v }));
	void caseId;

	const save = () => {
		const fields = toFields(draft);
		if (witness) {
			const before = witness as unknown as Record<string, unknown>;
			for (const [field, value] of Object.entries(fields)) {
				if ((before[field] ?? "") === (value ?? "")) continue;
				logAudit({
					entity: "Witness",
					recordId: witness.id,
					action: "Updated",
					field,
					oldValue: before[field] as string | undefined,
					newValue: value,
					userId,
				});
			}
			updateWitness(witness.id, fields);
			toast.success("Witness saved");
		} else {
			const created = createWitness({
				...fields,
				fkTicketID: ticketId,
				DateEntered: localDate(),
			});
			logAudit({
				entity: "Witness",
				recordId: created.id,
				action: "Created",
				userId,
			});
			toast.success("Witness saved");
			onSelect(created.id);
		}
	};

	const check = () => {
		if (!witness) return;
		const discrete = new Set(
			methods.filter((m) => m.SystemCode === "discrete").map((m) => m.id),
		);
		const res = conflictLines(
			{ ...witness, ...toFields(draft) },
			clients,
			(id) =>
				tickets
					.filter((t) => t.fkClientID === id && !t.ynDeleted)
					.map((t) => t.POT),
			(c) => Boolean(c.fkContactMethod && discrete.has(c.fkContactMethod)),
		);
		const result =
			res === "not-enough"
				? "Not enough information to check."
				: res.length === 0
					? msg("MSG_CLI_I01")
					: res.join("\n");
		createConflictCheckWitness({
			fkWitnessID: witness.id,
			WitnessName: [draft.firstName, draft.lastname].filter(Boolean).join(" "),
			DateOfCheck: new Date().toISOString().slice(0, 19),
			ResultsOfCheck: result,
			fkUserID: userId,
		});
		if (res !== "not-enough" && res.length === 0)
			toast.info(msg("MSG_CLI_I01"));
	};

	const field = (
		slug: string,
		label: string,
		key: keyof Draft,
		span: 2 | 3 | 6,
		extra: { type?: string; multiline?: boolean } = {},
	) => (
		<FieldSpan span={span}>
			<TextField
				data-testid={`input-witness-${slug}`}
				label={label}
				multiline={extra.multiline}
				onChange={set(key)}
				type={extra.type}
				value={draft[key]}
			/>
		</FieldSpan>
	);

	return (
		<form
			noValidate
			onSubmit={(e) => {
				e.preventDefault();
				save();
			}}
		>
			<FormSection title="Witness">
				{field("first-name", "First Name", "firstName", 3)}
				{field("lastname", "Lastname", "lastname", 3)}
				{field("address", "Address", "address", 6)}
				{field("city", "City", "city", 2)}
				{field("province", "Province", "prov", 2)}
				{field("postal", "Postal Code", "postal", 2)}
				{field("home-phone", "Home Phone", "homephone", 2, { type: "tel" })}
				{field("business-phone", "Business Phone", "businessphone", 2, {
					type: "tel",
				})}
				{field("ext", "Ext", "ext", 2)}
				{field("cell", "Cell", "cell", 2, { type: "tel" })}
				{field("fax", "Fax", "fax", 2, { type: "tel" })}
				{field("email", "Email", "email", 2, { type: "email" })}
				{field("drivers-licence", "Driver's Licence", "licence", 3)}
				{field("notes", "Notes", "notes", 6, { multiline: true })}
			</FormSection>
			<FormFooter
				extraActions={
					<Button
						data-testid="cases-witnesses-btn-check"
						disabledReason={witness ? undefined : "Save the witness first."}
						isDisabled={!witness}
						onPress={check}
						variant="secondary"
					>
						Check for conflicts now
					</Button>
				}
				onCancel={() => {
					setDraft(witness ? toDraft(witness) : EMPTY);
					onSelect(null);
				}}
				onDelete={witness ? () => setDeleting(true) : undefined}
				scope="cases-witnesses"
			/>
			<ConfirmDialog
				confirmLabel="Delete"
				data-testid="dlg-cases-witness-delete"
				isOpen={deleting}
				message="This removes the witness and cannot be undone."
				onConfirm={() => {
					if (!witness) return;
					removeWitness(witness.id);
					logAudit({
						entity: "Witness",
						recordId: witness.id,
						action: "Deleted",
						userId,
					});
					toast.success("Witness deleted");
					onSelect(null);
				}}
				onOpenChange={setDeleting}
				title="Delete this witness?"
				tone="danger"
			/>
		</form>
	);
}

/** `/cases/[id]/witnesses` (SCR-CASE-05): the witnesses of one ticket and the conflict checks against clients. */
export default function CasesWitnessesPage() {
	const router = useRouter();
	const pathname = usePathname() ?? "/";
	const params = useSearchParams();
	const id = useParams<{ id: string }>()?.id;
	const kase = useCases().find((c) => c.id === id && !c.ynDeleted);
	const tickets = useCaseTickets(id);
	const witnesses = useWitnesses();
	const checks = useConflictCheckWitnesses();

	const ticket =
		tickets.find((t) => t.id === params?.get("ticket")) ?? tickets[0];
	const rows = useMemo(
		() => witnesses.filter((w) => w.fkTicketID === ticket?.id),
		[witnesses, ticket?.id],
	);
	const wanted = params?.get("witness");
	// the first witness is open when none is chosen; "new" (or no witness at all) opens a blank form
	const selected =
		rows.find((w) => w.id === wanted) ??
		(wanted === "new" ? null : (rows[0] ?? null));
	const select = (w: string | null) => {
		const q = new URLSearchParams(params?.toString() ?? "");
		if (w) q.set("witness", w);
		else q.delete("witness");
		const qs = q.toString();
		router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
	};

	if (!kase || !ticket)
		return (
			<PageBody data-testid="page-cases-witnesses">
				<PageHeader
					breadcrumbs={[{ label: "Cases", href: "/cases" }]}
					title="Witnesses for this case"
				/>
				<EmptyState
					data-testid="cases-witnesses-unavailable"
					title={
						kase ? "No tickets on this case." : "This case is not available."
					}
				/>
			</PageBody>
		);

	const columns: Column<Witness>[] = [
		{
			id: "first-name",
			name: "First Name",
			isRowHeader: true,
			render: (w) => (
				<span className="flex items-center gap-2">
					<span className={w.id === selected?.id ? "font-semibold" : undefined}>
						{w.FirstName ?? ""}
					</span>
					{w.id === selected?.id ? <Badge tone="neutral">Open</Badge> : null}
				</span>
			),
		},
		{ id: "lastname", name: "Lastname", render: (w) => w.Lastname ?? "" },
		{
			id: "home-phone",
			name: "Home Phone",
			width: 160,
			render: (w) => w.homephone ?? "",
		},
		{ id: "cell", name: "Cell", width: 160, render: (w) => w.Cell ?? "" },
		{ id: "email", name: "Email", render: (w) => w.Email ?? "" },
	];
	const ids = new Set(rows.map((w) => w.id));
	const log = checks
		.filter((c) => c.fkWitnessID && ids.has(c.fkWitnessID))
		.sort((a, b) => b.DateOfCheck.localeCompare(a.DateOfCheck));

	return (
		<PageBody data-testid="page-cases-witnesses">
			<PageHeader
				breadcrumbs={[
					{ label: "Cases", href: "/cases" },
					{ label: String(kase.FileNumber), href: caseHref(kase.id) },
					{ label: "Witnesses" },
				]}
				meta={`Ticket ${ticket.POT}`}
				secondary={[
					<Button
						data-testid="cases-witnesses-btn-add"
						key="add"
						onPress={() => select("new")}
						variant="secondary"
					>
						<Plus aria-hidden="true" className="-ml-1 size-4" strokeWidth={2} />
						Add Witness
					</Button>,
					<Button
						data-testid="cases-witnesses-btn-back"
						key="back"
						onPress={() => router.push(caseTicketHref(kase.id, ticket.id))}
						variant="ghost"
					>
						Back to ticket
					</Button>,
				]}
				title="Witnesses for this case"
			/>
			<div className="flex flex-col gap-8">
				<section aria-label="Witnesses list">
					<h2 className="text-body text-fg mb-3 font-semibold">
						Witnesses ({rows.length})
					</h2>
					<DataTable
						aria-label="Witnesses"
						columns={columns}
						data-testid="tbl-cases-witnesses"
						empty={
							<EmptyState
								data-testid="cases-witnesses-empty"
								title="No witnesses yet."
							/>
						}
						getRowId={(w) => w.id}
						onRowAction={(w) => select(w.id)}
						pageSize={5}
						rowDataAttrs={(w) => ({
							"data-row": "witness",
							"data-witness-id": w.id,
						})}
						rows={rows}
					/>
				</section>
				<WitnessForm
					caseId={kase.id}
					key={selected?.id ?? "new"}
					onSelect={select}
					ticketId={ticket.id}
					witness={selected}
				/>
				<section
					aria-label="Conflict checks"
					data-testid="pnl-witnesses-conflict-checks"
				>
					<h2 className="text-body text-fg mb-3 font-semibold">
						Conflict checks
					</h2>
					{log.length === 0 ? (
						<p className="text-body text-fg-muted">No conflict checks yet.</p>
					) : (
						<ul className="flex flex-col">
							{log.map((c) => (
								<li
									className="border-line border-b py-3 last:border-b-0"
									data-check-id={c.id}
									data-row="conflict-check"
									key={c.id}
								>
									<div className="text-caption text-fg-muted">
										{formatDateTime(c.DateOfCheck)} · {c.WitnessName}
									</div>
									<div className="text-body whitespace-pre-line">
										{c.ResultsOfCheck}
									</div>
								</li>
							))}
						</ul>
					)}
				</section>
			</div>
		</PageBody>
	);
}
