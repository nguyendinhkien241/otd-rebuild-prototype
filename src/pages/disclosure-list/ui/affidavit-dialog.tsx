"use client";

import { Plus, X } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { useMemo, useState } from "react";
import { useAgents } from "@/entities/agent";
import { useAgentStatuses } from "@/entities/agent-status";
import { useClients } from "@/entities/client";
import { useDisclosureSends } from "@/entities/disclosure-send";
import { useProgramSettings } from "@/entities/program-settings";
import { useTickets } from "@/entities/ticket";
import { nameOf } from "@/features/disclosure-flow";
import { formatDate } from "@/shared/lib/format";
import { msg } from "@/shared/lib/messages";
import {
	Button,
	type Column,
	ComboBox,
	DataTable,
	DateCell,
	DatePicker,
	type DateValue,
	EmptyState,
	type FieldErrorRef,
	FieldSpan,
	FormDialog,
	FormSection,
	IconButton,
	type Key,
	Mono,
	ReadOnlyField,
	Select,
	type Selection,
	TextField,
	toast,
} from "@/shared/ui";

const SLUG = "disclosure-affidavit";
const SERVED_BY = [
	{ id: "personally", label: "Personally Served" },
	{ id: "faxed", label: "Faxed" },
];

interface TicketRow {
	id: string;
	pot: string;
	file: string;
	lastSent: string;
	sentDates: string[];
}

/** SCR-DISC-07: Disclosure Affidavit (DOC-DISC-03), and with `mode=multiple` the version listing the faxed request dates. */
export function AffidavitDialog({
	isOpen,
	onOpenChange,
}: {
	isOpen: boolean;
	onOpenChange: (open: boolean) => void;
}) {
	return isOpen ? <AffidavitForm onOpenChange={onOpenChange} /> : null;
}

function AffidavitForm({
	onOpenChange,
}: {
	onOpenChange: (open: boolean) => void;
}) {
	const params = useSearchParams();
	const multiple = params?.get("mode") === "multiple";
	const fixedClient = params?.get("client") ?? null;
	const clients = useClients();
	const tickets = useTickets();
	const sends = useDisclosureSends();
	const agents = useAgents();
	const statuses = useAgentStatuses();
	const [settings] = useProgramSettings();

	const [clientId, setClientId] = useState<string | null>(fixedClient);
	const [selected, setSelected] = useState<Set<Key>>(new Set());
	const [agentId, setAgentId] = useState<Key | null>(null);
	const [dateServed, setDateServed] = useState<DateValue | null>(null);
	const [person, setPerson] = useState("");
	const [servedBy, setServedBy] = useState<Key | null>(null);
	const [dates, setDates] = useState<string[]>([]);
	const [addDate, setAddDate] = useState<DateValue | null>(null);
	const [submitted, setSubmitted] = useState(false);

	const clientOptions = useMemo(
		() =>
			clients
				.filter((c) => !c.ynDeleted)
				.map((c) => ({ id: c.id, label: nameOf(c) }))
				.sort((a, b) => a.label.localeCompare(b.label)),
		[clients],
	);

	const rows = useMemo<TicketRow[]>(() => {
		if (!clientId) return [];
		const out: TicketRow[] = [];
		for (const t of tickets) {
			if (t.ynDeleted || t.fkClientID !== clientId) continue;
			const own = sends.filter((s) => s.fkTicketID === t.id);
			if (own.length === 0) continue;
			const sentDates = [...new Set(own.map((s) => s.DateSent))].sort();
			out.push({
				id: t.id,
				pot: t.POT,
				file: t.fkTicketFileNumberID.replace("case-", ""),
				lastSent: sentDates[sentDates.length - 1] ?? "",
				sentDates,
			});
		}
		return out.sort((a, b) => a.pot.localeCompare(b.pot));
	}, [clientId, tickets, sends]);

	const agentOptions = useMemo(() => {
		const inactive = new Set(
			statuses.filter((s) => !s.ynIsAgentActive).map((s) => s.id),
		);
		const install = settings?.fkCompanyInstallID;
		return agents
			.filter(
				(a) =>
					!a.ynDeleted &&
					!(a.fkAgentStatusID && inactive.has(a.fkAgentStatusID)) &&
					(!install || a.fkCompanyID === install),
			)
			.map((a) => ({ id: a.id, label: a.Name }));
	}, [agents, statuses, settings]);

	const recomputeDates = (ids: Set<Key>) =>
		setDates(
			[
				...new Set(
					rows.filter((r) => ids.has(r.id)).flatMap((r) => r.sentDates),
				),
			].sort(),
		);

	const onSelection = (keys: Selection) => {
		const next =
			keys === "all" ? new Set<Key>(rows.map((r) => r.id)) : new Set(keys);
		setSelected(next);
		recomputeDates(next);
	};

	const changeClient = (key: Key | null) => {
		setClientId(key ? String(key) : null);
		setSelected(new Set());
		setDates([]);
	};

	const columns: Column<TicketRow>[] = [
		{
			id: "pot",
			name: "POT",
			isRowHeader: true,
			width: 160,
			render: (r) => <Mono>{r.pot}</Mono>,
		},
		{
			id: "case",
			name: "Case",
			width: 120,
			render: (r) => <Mono>{r.file}</Mono>,
		},
		{
			id: "last-sent",
			name: "Last Sent",
			render: (r) => <DateCell value={r.lastSent} />,
		},
	];

	const clientMissing = !clientId;
	const ticketsMissing = selected.size === 0;
	const agentMissing = !agentId;
	const datesMissing = multiple && dates.length === 0;
	const errors: FieldErrorRef[] = [];
	if (submitted) {
		if (clientMissing)
			errors.push({ field: `input-${SLUG}-client`, label: "Client" });
		if (ticketsMissing)
			errors.push({ field: `tbl-${SLUG}-tickets`, label: "Tickets" });
		if (agentMissing)
			errors.push({ field: `input-${SLUG}-agent`, label: "Agent" });
		if (datesMissing)
			errors.push({
				field: `input-${SLUG}-faxed-dates`,
				label: "Faxed Request Dates",
			});
	}

	const submit = () => {
		setSubmitted(true);
		if (clientMissing || ticketsMissing || agentMissing || datesMissing) return;
		toast.success("Affidavit PDF generated");
		onOpenChange(false);
	};

	const add = () => {
		if (!addDate) return;
		const v = addDate.toString();
		if (dates.includes(v)) return;
		setDates([...dates, v].sort());
		setAddDate(null);
	};

	return (
		<FormDialog
			errors={errors}
			isOpen
			onOpenChange={onOpenChange}
			onSubmit={submit}
			slug={SLUG}
			submitLabel="Generate PDF"
			title={
				multiple
					? "Disclosure Affidavit for Multiple Faxed Requests"
					: "Disclosure Affidavit"
			}
		>
			<FormSection title="Client and tickets">
				<FieldSpan span={6}>
					{fixedClient ? (
						<div data-testid={`input-${SLUG}-client`}>
							<ReadOnlyField label="Client">
								{nameOf(clients.find((c) => c.id === fixedClient))}
							</ReadOnlyField>
						</div>
					) : (
						<ComboBox
							data-testid={`input-${SLUG}-client`}
							error={
								submitted && clientMissing
									? `${msg("MSG_GLOBAL_E13")} Client`
									: undefined
							}
							isRequired
							label="Client"
							onSelectionChange={changeClient}
							options={clientOptions}
							placeholder="Search clients"
							selectedKey={clientId}
						/>
					)}
				</FieldSpan>
				<FieldSpan span={6}>
					<div className="flex flex-col gap-1.5" data-required="true">
						<span className="text-caption text-fg-2 font-medium">
							Tickets *
						</span>
						<DataTable
							aria-label="Tickets"
							columns={columns}
							data-testid={`tbl-${SLUG}-tickets`}
							dependencies={[selected]}
							empty={
								<EmptyState
									title={
										clientId
											? "This client has no ticket with a recorded disclosure request."
											: "Choose a client to list its tickets."
									}
								/>
							}
							getRowId={(r) => r.id}
							onSelectionChange={onSelection}
							rowDataAttrs={(r) => ({
								"data-row": "affidavit-ticket",
								"data-pot": r.pot,
							})}
							rows={rows}
							selectedKeys={selected}
							selectionMode="multiple"
						/>
						{submitted && ticketsMissing ? (
							<p className="text-caption text-danger" role="alert">
								{msg("MSG_GLOBAL_E18")}
							</p>
						) : null}
					</div>
				</FieldSpan>
			</FormSection>
			<FormSection title="Affidavit">
				<FieldSpan span={3}>
					<ComboBox
						data-testid={`input-${SLUG}-agent`}
						error={submitted && agentMissing ? msg("MSG_DISC_E13") : undefined}
						isRequired
						label="Agent"
						onSelectionChange={setAgentId}
						options={agentOptions}
						placeholder="Search agents"
						selectedKey={agentId}
					/>
				</FieldSpan>
				<FieldSpan span={3}>
					<DatePicker
						data-testid={`input-${SLUG}-date-served`}
						label="Date Served"
						onChange={setDateServed}
						value={dateServed}
					/>
				</FieldSpan>
				<FieldSpan span={3}>
					<TextField
						data-testid={`input-${SLUG}-person-served`}
						label="Person Served"
						onChange={setPerson}
						value={person}
					/>
				</FieldSpan>
				<FieldSpan span={3}>
					<Select
						data-testid={`select-${SLUG}-served-by`}
						label="Served By"
						onSelectionChange={setServedBy}
						options={SERVED_BY}
						selectedKey={servedBy}
					/>
				</FieldSpan>
			</FormSection>
			{multiple ? (
				<FormSection title="Faxed request dates">
					<FieldSpan span={6}>
						<fieldset
							aria-label="Faxed Request Dates"
							className="m-0 flex min-w-0 flex-col gap-3 border-0 p-0"
							data-testid={`input-${SLUG}-faxed-dates`}
						>
							<legend className="text-caption text-fg-2 mb-3 font-medium">
								Faxed Request Dates *
							</legend>
							{dates.length === 0 ? (
								<p className="text-body text-fg-muted">
									No dates yet. They are suggested from the tickets you select.
								</p>
							) : (
								<ul className="flex flex-wrap gap-2">
									{dates.map((v) => (
										<li
											className="rounded-control border-line bg-rail text-body flex h-8 items-center gap-1 border pr-1 pl-3"
											key={v}
										>
											<span className="tabular-nums">{formatDate(v)}</span>
											<IconButton
												data-testid={`${SLUG}-btn-remove-${v}`}
												icon={<X />}
												label="Remove date"
												onPress={() => setDates(dates.filter((x) => x !== v))}
												size="sm"
											/>
										</li>
									))}
								</ul>
							)}
							{submitted && datesMissing ? (
								<p className="text-caption text-danger" role="alert">
									{msg("MSG_DISC_E15")}
								</p>
							) : null}
							<div className="flex items-end gap-3">
								<div className="w-56">
									<DatePicker
										data-testid={`input-${SLUG}-add-date`}
										label="Add date"
										onChange={setAddDate}
										value={addDate}
									/>
								</div>
								<Button
									data-testid={`${SLUG}-btn-add`}
									onPress={add}
									variant="secondary"
								>
									<Plus
										aria-hidden="true"
										className="-ml-1 size-4"
										strokeWidth={2}
									/>
									Add
								</Button>
							</div>
						</fieldset>
					</FieldSpan>
				</FormSection>
			) : null}
		</FormDialog>
	);
}
