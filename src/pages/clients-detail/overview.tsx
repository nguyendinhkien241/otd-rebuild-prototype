"use client";

import {
	Briefcase,
	CalendarDays,
	MessageSquare,
	Pencil,
	Plus,
	Ticket as TicketIcon,
} from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { type ReactNode, useEffect, useState } from "react";
import { useCases } from "@/entities/case";
import type { Client } from "@/entities/client";
import { useClientDocuments } from "@/entities/client-documents";
import { useContactMethods } from "@/entities/contact-method";
import { useCourts } from "@/entities/court";
import { useDispositions } from "@/entities/disposition";
import { useInterpreteurs } from "@/entities/interpreteur";
import { useOffenseSections } from "@/entities/offense-section";
import { useOffenseWordings } from "@/entities/offense-wording";
import {
	type Ticket,
	TicketTicketPartLabels,
	useTickets,
} from "@/entities/ticket";
import { useUsers } from "@/entities/user";
import {
	caseHref,
	casesCreateHref,
	clientFullName,
	clientHistoryHref,
	deleteBlockedReason,
	disclosureAffidavitHref,
	runConflictCheck,
	ticketHref,
	trustPaymentHref,
	useDeleteClient,
} from "@/features/clients-core";
import { formatDate, formatTime } from "@/shared/lib/format";
import { msg } from "@/shared/lib/messages";
import { useDialogParam } from "@/shared/lib/use-dialog-param";
import {
	Badge,
	Banner,
	Button,
	type Column,
	DataField,
	DataTable,
	DateCell,
	Dialog,
	DialogBody,
	DialogFooter,
	EmptyState,
	InfoPanel,
	Link,
	MoneyCell,
	Mono,
	PageBody,
	PageHeader,
	type PageHeaderMoreItem,
	SummaryStrip,
	Tab,
	TabList,
	TabPanel,
	Tabs,
	toast,
} from "@/shared/ui";
import { ClientsConflictCheckDialog } from "@/widgets/clients-conflict-check";
import { ClientsFinancialReportDialog } from "@/widgets/clients-financial-report";

type TabId = "cases" | "tickets" | "documents";
const TAB_IDS: TabId[] = ["cases", "tickets", "documents"];

/** A read-only value; an empty one shows "Not provided" so it does not look like a display error. */
function show(value: string | undefined): ReactNode {
	return value ? value : <span className="text-fg-muted">Not provided</span>;
}

/** Open the row that `?ticket=` points at: tinted row, scrolled into view. */
const CURRENT_ROW = "[&_tr[aria-current=true]>td]:bg-subtle";

/** SCR-CLI-08: the client at a glance (view mode of `/clients/[id]`). */
export function ClientOverview({ client }: { client: Client }) {
	const router = useRouter();
	const params = useSearchParams();
	const isActive = !client.ynDeleted;
	const here = `/clients/${client.id}`;

	const cases = useCases().filter(
		(c) => c.fkClientID === client.id && !c.ynDeleted,
	);
	const allTickets = useTickets();
	const tickets = allTickets.filter(
		(t) => t.fkClientID === client.id && !t.ynDeleted,
	);
	const documents = useClientDocuments()
		.filter((d) => d.fkClientID === client.id && !d.ynDeleted)
		.sort((a, b) => b.DateCreated.localeCompare(a.DateCreated));
	const contactMethods = useContactMethods();
	const languages = useInterpreteurs();
	const courts = useCourts();
	const sections = useOffenseSections();
	const wordings = useOffenseWordings();
	const dispositions = useDispositions();
	const users = useUsers();
	const allCases = useCases();

	const method = contactMethods.find((m) => m.id === client.fkContactMethod);
	const isDiscrete = method?.SystemCode === "discrete";
	const language = languages.find((l) => l.id === client.fkLanguageID);

	const conflicts = useDialogParam("clients-conflict-check", { clear: [] });
	const financial = useDialogParam("clients-financial-report", { clear: [] });
	const del = useDeleteClient({ onDeleted: () => router.push("/clients") });
	const [pictureOpen, setPictureOpen] = useState(false);

	const requestedTab = params?.get("tab");
	const ticketParam = params?.get("ticket");
	const [tab, setTab] = useState<TabId>(
		ticketParam
			? "tickets"
			: TAB_IDS.includes(requestedTab as TabId)
				? (requestedTab as TabId)
				: "cases",
	);
	useEffect(() => {
		if (!ticketParam) return;
		document
			.querySelector('[data-row="ticket"][aria-current="true"]')
			?.scrollIntoView({ block: "center" });
	}, [ticketParam]);

	const blocked = deleteBlockedReason(client);

	const more: PageHeaderMoreItem[] = [
		...(isActive
			? [
					{
						id: "conflicts",
						label: "Check for conflicts now",
						"data-testid": "clients-detail-btn-conflicts",
						onAction: () => {
							runConflictCheck(client);
							conflicts.open();
						},
					},
				]
			: []),
		{
			id: "history",
			label: "Client History",
			"data-testid": "clients-detail-btn-history",
			onAction: () => router.push(clientHistoryHref(client.id)),
		},
		...(isActive
			? [
					{
						id: "financial",
						label: "Financial Form",
						"data-testid": "clients-detail-btn-financial",
						onAction: financial.open,
					},
				]
			: []),
		{
			id: "sec59",
			label: "Print Sec. 59",
			"data-testid": "clients-detail-btn-sec59",
			onAction: () => toast.success("PDF ready"),
		},
		...(isActive
			? [
					{
						id: "affidavit",
						label: "Disclosure Affidavit",
						"data-testid": "clients-detail-btn-affidavit",
						onAction: () => router.push(disclosureAffidavitHref(client.id)),
					},
					{
						id: "delete",
						label: "Delete Client",
						danger: true,
						"data-testid": "clients-detail-btn-delete",
						isDisabled: blocked !== undefined,
						disabledReason: blocked,
						onAction: () => del.request(client),
					},
				]
			: []),
	];

	const caseColumns: Column<(typeof cases)[number]>[] = [
		{
			id: "file",
			name: "File #",
			width: 120,
			isRowHeader: true,
			render: (c) => (
				<Link data-testid="clients-detail-link-case" href={caseHref(c.id)}>
					<Mono>{c.FileNumber}</Mono>
				</Link>
			),
		},
		{
			id: "status",
			name: "Status",
			width: 112,
			render: (c) => (
				<Badge tone={c.Status === "Open" ? "open" : "closed"}>{c.Status}</Badge>
			),
		},
		{
			id: "court",
			name: "Court",
			render: (c) => courts.find((x) => x.id === c.fkCourtID)?.CourtName ?? "",
		},
		{
			id: "first-appearance",
			name: "1st Appearance Date",
			width: 200,
			render: (c) => <DateCell value={c["1stApp"]} />,
		},
		{
			id: "total-fee",
			name: "Total Fee",
			width: 140,
			align: "right",
			render: (c) => <MoneyCell value={c.FeeTotal} />,
		},
	];

	const ticketColumns: Column<Ticket>[] = [
		{
			id: "pot",
			name: "POT #",
			width: 150,
			isRowHeader: true,
			render: (t) => (
				<Link
					data-testid="clients-detail-link-ticket"
					href={ticketHref(t.fkTicketFileNumberID, t.id, client.id)}
				>
					<Mono>{t.POT}</Mono>
				</Link>
			),
		},
		{
			id: "file",
			name: "File #",
			width: 112,
			render: (t) => (
				<Mono>
					{allCases.find((c) => c.id === t.fkTicketFileNumberID)?.FileNumber ??
						""}
				</Mono>
			),
		},
		{
			id: "part",
			name: "Part",
			width: 104,
			render: (t) => TicketTicketPartLabels[t.TicketPart],
		},
		{
			id: "section",
			name: "Offence Section",
			width: 152,
			render: (t) =>
				sections.find((s) => s.id === t.fkOffenseSectionID)?.SectionNumber ??
				"",
		},
		{
			id: "wording",
			name: "Offence Wording",
			wrap: true,
			render: (t) =>
				wordings.find((w) => w.id === t.fkOffenseWordingID)?.Description ?? "",
		},
		{
			id: "disposition",
			name: "Disposition",
			width: 152,
			render: (t) =>
				dispositions.find((x) => x.id === t.Disposition)?.Description ?? "",
		},
	];

	const documentColumns: Column<(typeof documents)[number]>[] = [
		{
			id: "name",
			name: "Name",
			isRowHeader: true,
			render: (d) => d.ReportName,
		},
		{
			id: "date",
			name: "Date",
			width: 160,
			render: (d) => <DateCell value={d.DateCreated} />,
		},
		{
			id: "time",
			name: "Time",
			width: 120,
			render: (d) => formatTime(d.TimeCreated),
		},
		{
			id: "uploaded-by",
			name: "Uploaded By",
			width: 200,
			render: (d) =>
				users.find((u) => u.id === d.fkUploadedByUserID)?.FullName ?? "",
		},
	];

	const addCaseAction = isActive ? (
		<Button
			data-testid="clients-detail-empty-btn-add-case"
			onPress={() => router.push(casesCreateHref(client.id, here))}
			variant="secondary"
		>
			<Plus aria-hidden="true" className="-ml-1 size-4" strokeWidth={2} />
			Add New Case
		</Button>
	) : undefined;

	return (
		<PageBody data-testid="page-clients-detail">
			<PageHeader
				breadcrumbs={[
					{ label: "Clients", href: "/clients" },
					{ label: clientFullName(client) },
				]}
				more={more}
				moreTestId="clients-detail-btn-more"
				primary={
					isActive ? (
						<Button
							data-testid="clients-detail-btn-edit"
							onPress={() => router.replace(`${here}?edit=1`)}
							variant="primary"
						>
							<Pencil
								aria-hidden="true"
								className="-ml-0.5 size-4"
								strokeWidth={1.75}
							/>
							Edit
						</Button>
					) : undefined
				}
				secondary={
					isActive
						? [
								<Button
									data-testid="clients-detail-btn-add-case"
									key="add-case"
									onPress={() => router.push(casesCreateHref(client.id, here))}
									variant="secondary"
								>
									<Plus
										aria-hidden="true"
										className="text-fg-muted -ml-0.5 size-4"
										strokeWidth={1.75}
									/>
									Add New Case
								</Button>,
								<Button
									data-testid="clients-detail-btn-trust-payment"
									key="trust-payment"
									onPress={() => router.push(trustPaymentHref(client.id))}
									variant="secondary"
								>
									<Plus
										aria-hidden="true"
										className="-ml-1 size-4"
										strokeWidth={2}
									/>
									Trust Payment
								</Button>,
							]
						: undefined
				}
				status={
					<Badge tone={isActive ? "open" : "closed"}>
						{isActive ? "Active" : "Deleted"}
					</Badge>
				}
				title={clientFullName(client)}
			/>

			<div className="flex flex-col gap-6">
				{isActive ? null : (
					<Banner
						action={
							<Button
								data-testid="clients-detail-btn-open-deleted"
								onPress={() => router.push("/clients/deleted")}
								size="sm"
								variant="secondary"
							>
								Open deleted clients
							</Button>
						}
						data-testid="banner-clients-detail-deleted"
						tone="warning"
					>
						This client is deleted. The file is read-only; restore it from the
						deleted clients list.
					</Banner>
				)}
				{isDiscrete ? (
					<Banner data-testid="banner-clients-detail-discrete" tone="warning">
						{msg("MSG_CLI_W01")}
					</Banner>
				) : null}

				<SummaryStrip
					data-testid="pnl-clients-detail-summary"
					items={[
						{
							id: "cases",
							label: "Cases",
							icon: <Briefcase />,
							value: cases.length,
						},
						{
							id: "tickets",
							label: "Tickets",
							icon: <TicketIcon />,
							value: tickets.length,
						},
						{
							id: "intake-date",
							label: "Intake Date",
							icon: <CalendarDays />,
							value: formatDate(client.IntakeDate),
						},
						{
							id: "contact-method",
							label: "Contact Method",
							icon: <MessageSquare />,
							value: method?.Description ?? "",
						},
					]}
				/>

				<InfoPanel
					aria-label="Client details"
					data-testid="pnl-clients-detail-info"
					groups={[
						{
							id: "contact",
							title: "Contact",
							children: (
								<>
									<DataField label="Name" span={2}>
										{clientFullName(client)}
									</DataField>
									<DataField label="Phone">
										{!client.homephone ? show("") : null}
										{client.homephone
											? `${client.homephone}${client.Ext ? ` ext. ${client.Ext}` : ""}`
											: ""}
									</DataField>
									<DataField label="Cell">{show(client.Cell)}</DataField>
									<DataField label="Email" span={2}>
										{show(client.Email)}
									</DataField>
									<DataField label="Address" span={2}>
										{client.Address ||
										client.City ||
										client.Prov ||
										client.Postal
											? null
											: show("")}
										{[client.Address, client.City, client.Prov, client.Postal]
											.filter(Boolean)
											.join(", ")}
									</DataField>
								</>
							),
						},
						...(client.CVORNumber
							? [
									{
										id: "authorized",
										title: "Authorized Person",
										children: (
											<>
												<DataField label="Name">{client.CVORNumber}</DataField>
												<DataField label="Relationship">
													{show(client.AuthorizedRelationship)}
												</DataField>
												<DataField label="Authorized Phone">
													{show(client.AuthorizedPhone)}
												</DataField>
												<DataField label="Authorized Email" span={2}>
													{show(client.AuthorizedEmail)}
												</DataField>
											</>
										),
									},
								]
							: []),
						{
							id: "profile",
							title: "Profile",
							columns: 1 as const,
							children: (
								<>
									<DataField label="Court Language">
										{show(language?.Language)}
									</DataField>
									<DataField label="Notes">{show(client.Notes)}</DataField>
									<DataField label="Client Licence/Picture">
										{client.ClientImageFile ? (
											<span className="flex items-center gap-2">
												<span
													className="truncate"
													title={client.ClientImageFile}
												>
													{client.ClientImageFile}
												</span>
												<Button
													data-testid="clients-detail-btn-view-picture"
													onPress={() => setPictureOpen(true)}
													size="sm"
													variant="ghost"
												>
													View larger
												</Button>
											</span>
										) : (
											"No picture"
										)}
									</DataField>
								</>
							),
						},
					]}
				/>

				<div className={CURRENT_ROW}>
					<Tabs
						data-testid="clients-detail-tabs"
						onSelectionChange={(k) => setTab(String(k) as TabId)}
						selectedKey={tab}
						variant="card"
					>
						<TabList aria-label="Client sections">
							<Tab
								count={cases.length}
								data-testid="clients-detail-tab-cases"
								id="cases"
							>
								Cases
							</Tab>
							<Tab
								count={tickets.length}
								data-testid="clients-detail-tab-tickets"
								id="tickets"
							>
								Tickets
							</Tab>
							<Tab
								count={documents.length}
								data-testid="clients-detail-tab-documents"
								id="documents"
							>
								Documents
							</Tab>
						</TabList>
						<TabPanel id="cases">
							<DataTable
								aria-label="Cases"
								columns={caseColumns}
								data-testid="tbl-clients-detail-cases"
								empty={
									<EmptyState action={addCaseAction} title="No cases yet." />
								}
								getRowId={(c) => c.id}
								onRowAction={(c) => router.push(caseHref(c.id))}
								rowDataAttrs={(c) => ({
									"data-row": "case",
									"data-file-number": String(c.FileNumber),
								})}
								rows={cases}
							/>
						</TabPanel>
						<TabPanel id="tickets">
							<DataTable
								aria-label="Tickets"
								columns={ticketColumns}
								data-testid="tbl-clients-detail-tickets"
								dependencies={[ticketParam]}
								empty={<EmptyState title="No tickets yet." />}
								getRowId={(t) => t.id}
								onRowAction={(t) =>
									router.push(
										ticketHref(t.fkTicketFileNumberID, t.id, client.id),
									)
								}
								rowDataAttrs={(t) => ({
									"data-row": "ticket",
									"data-pot": t.POT,
									"aria-current": String(t.id === ticketParam),
								})}
								rows={tickets}
							/>
						</TabPanel>
						<TabPanel id="documents">
							<DataTable
								aria-label="Documents"
								columns={documentColumns}
								data-testid="tbl-clients-detail-documents"
								empty={<EmptyState title="No documents yet." />}
								getRowId={(d) => d.id}
								onRowAction={() =>
									router.push(clientHistoryHref(client.id, "documents"))
								}
								rowDataAttrs={(d) => ({
									"data-row": "client-document",
									"data-document-id": d.id,
								})}
								rows={documents}
							/>
						</TabPanel>
					</Tabs>
				</div>
			</div>

			<ClientsConflictCheckDialog client={client} />
			<ClientsFinancialReportDialog client={client} />
			{del.dialog}
			<Dialog
				data-testid="dlg-clients-image"
				isOpen={pictureOpen}
				onOpenChange={setPictureOpen}
				size="lg"
				slug="clients-image"
				title="Client Licence/Picture"
			>
				<DialogBody slug="clients-image">
					<div className="border-line bg-rail text-body text-fg-muted rounded-surface flex h-80 items-center justify-center border">
						{client.ClientImageFile ?? "No picture"}
					</div>
				</DialogBody>
				<DialogFooter>
					<Button
						data-testid="clients-image-btn-close"
						onPress={() => setPictureOpen(false)}
						variant="secondary"
					>
						Close
					</Button>
				</DialogFooter>
			</Dialog>
		</PageBody>
	);
}
