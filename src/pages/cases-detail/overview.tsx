"use client";

import {
	CalendarDays,
	HandCoins,
	Landmark,
	Pencil,
	Plus,
	Receipt,
} from "lucide-react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useMemo } from "react";
import type { Case } from "@/entities/case";
import { useCaseTasks } from "@/entities/case-task";
import { useCourtHistories } from "@/entities/court-history";
import { useTicketTypes } from "@/entities/ticket-type";
import {
	caseDisclosureHref,
	caseDisclosureRequestHref,
	caseLettersHref,
	caseSubContractingHref,
	caseTaskHref,
	caseTasksHref,
	caseTrustPaymentHref,
	caseWorkSheetHref,
	clientHref,
	clientName,
	nextCourtLabel,
	useCaseLookups,
	useCaseMoneyMap,
	useCaseTickets,
	useCloseReopenCase,
} from "@/features/cases-core";
import {
	formatDate,
	formatMoney,
	formatTime,
	localDate,
} from "@/shared/lib/format";
import { msg } from "@/shared/lib/messages";
import { useDialogParam } from "@/shared/lib/use-dialog-param";
import { useEditParam } from "@/shared/lib/use-edit-param";
import {
	Badge,
	Banner,
	Button,
	type Column,
	DataField,
	DataTable,
	DateCell,
	EmptyState,
	InfoPanel,
	Link,
	Mono,
	PageBody,
	PageHeader,
	type PageHeaderMoreItem,
	SummaryStrip,
	Tab,
	TabList,
	TabPanel,
	Tabs,
} from "@/shared/ui";
import { CasesCourtDateDialog } from "@/widgets/cases-court-date";
import { CasesCourtDocumentsDialog } from "@/widgets/cases-court-documents";
import { CasesCourtHistoryDialog } from "@/widgets/cases-court-history";
import { CasesFinancial } from "@/widgets/cases-financial";
import { CasesHistoryDialog } from "@/widgets/cases-history";
import { CasesTicketDialog } from "@/widgets/cases-ticket";
import { CaseTicketsTable } from "./tickets-table";

const TABS = ["tickets", "financial", "court-history", "tasks"] as const;
type TabId = (typeof TABS)[number];

/** `/cases/[id]` in view mode (SCR-CASE-16): what a person needs to answer a call or pick the next step. */
export function CasesDetailOverview({ kase }: { kase: Case }) {
	const router = useRouter();
	const pathname = usePathname() ?? "/";
	const params = useSearchParams();
	const { startEdit } = useEditParam();
	const closeReopen = useCloseReopenCase();
	const ticketDialog = useDialogParam("cases-ticket", {
		clear: ["ticket", "office"],
	});
	const courtDateDialog = useDialogParam("cases-court-date");
	const courtHistoryDialog = useDialogParam("cases-court-history");
	const documentsDialog = useDialogParam("cases-court-documents");
	const historyDialog = useDialogParam("cases-history", { clear: ["ticket"] });

	const lookups = useCaseLookups();
	const types = useTicketTypes();
	const tickets = useCaseTickets(kase.id);
	const money = useCaseMoneyMap().get(kase.id);
	const histories = useCourtHistories();
	const allTasks = useCaseTasks();
	const today = localDate();

	const client = lookups.clientById(kase.fkClientID);
	const isOpen = kase.Status === "Open";
	const type = nextCourtLabel(kase, types);

	const rawTab = params?.get("tab");
	const tab: TabId = (TABS as readonly string[]).includes(rawTab ?? "")
		? (rawTab as TabId)
		: "tickets";
	const setTab = (next: string) => {
		const q = new URLSearchParams(params?.toString() ?? "");
		if (next === "tickets") q.delete("tab");
		else q.set("tab", next);
		const qs = q.toString();
		router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
	};

	const courtRows = useMemo(
		() =>
			histories
				.filter((h) => h.fkTicketFileNumberID === kase.id)
				.sort((a, b) => b.CourtDate.localeCompare(a.CourtDate)),
		[histories, kase.id],
	);
	const taskRows = useMemo(() => {
		const ids = new Set(tickets.map((t) => t.id));
		return allTasks.filter((t) => !t.ynDeleted && ids.has(t.fkTicketID));
	}, [allTasks, tickets]);
	const potOf = (ticketId: string) =>
		tickets.find((t) => t.id === ticketId)?.POT ?? "";

	const courtColumns: Column<(typeof courtRows)[number]>[] = [
		{
			id: "court-date",
			name: "Court Date",
			width: 160,
			isRowHeader: true,
			render: (c) => <DateCell value={c.CourtDate} />,
		},
		{ id: "time", name: "Time", width: 112, render: (c) => formatTime(c.Time) },
		{ id: "room", name: "Room", width: 96, render: (c) => c.Room ?? "" },
		{
			id: "type",
			name: "Appearance Type",
			render: (c) => lookups.typeName(c.Type) || (c.Type ?? ""),
		},
	];
	const taskColumns: Column<(typeof taskRows)[number]>[] = [
		{
			id: "description",
			name: "Description",
			isRowHeader: true,
			render: (t) => t.TaskDescription,
		},
		{
			id: "ticket",
			name: "Ticket",
			width: 136,
			render: (t) => <Mono>{potOf(t.fkTicketID)}</Mono>,
		},
		{
			id: "due-date",
			name: "Due Date",
			width: 160,
			render: (t) => (
				<DateCell
					overdue={
						!t.DateCompleted && Boolean(t.DateDue) && (t.DateDue ?? "") < today
					}
					value={t.DateDue}
				/>
			),
		},
		{
			id: "assigned-to",
			name: "Assigned To",
			width: 200,
			render: (t) => lookups.userName(t.fkUserToID),
		},
		{
			id: "status",
			name: "Status",
			width: 104,
			render: (t) => (
				<Badge tone={t.DateCompleted ? "closed" : "open"}>
					{t.DateCompleted ? "Complete" : "Open"}
				</Badge>
			),
		},
	];

	const noTicket = tickets.length === 0;
	const firstTicket = tickets[0]?.id;
	const more: PageHeaderMoreItem[] = [
		{
			id: "court-history",
			label: "Court History",
			onAction: courtHistoryDialog.open,
			"data-testid": "cases-detail-btn-court-history",
		},
		{
			id: "financial",
			label: "Financial",
			onAction: () => setTab("financial"),
			"data-testid": "cases-detail-btn-financial",
		},
		{
			id: "letters",
			label: "Letters",
			href: caseLettersHref(kase.id),
			"data-testid": "cases-detail-btn-letters",
		},
		{
			id: "work-sheet",
			label: "Work Sheet",
			href: caseWorkSheetHref(kase.id),
			"data-testid": "cases-detail-btn-work-sheet",
		},
		{
			id: "court-documents",
			label: "Court Documents",
			onAction: documentsDialog.open,
			"data-testid": "cases-detail-btn-court-documents",
		},
		{
			id: "history",
			label: "History",
			onAction: historyDialog.open,
			"data-testid": "cases-detail-btn-history",
		},
		{
			id: "tasks",
			label: "Tasks",
			href: caseTasksHref(kase.id),
			"data-testid": "cases-detail-btn-tasks",
		},
		{
			id: "trust-payment",
			label: "Trust Payment",
			href: firstTicket
				? caseTrustPaymentHref(kase.id, firstTicket)
				: undefined,
			isDisabled: noTicket,
			disabledReason: noTicket ? "Add a ticket first." : undefined,
			"data-testid": "cases-detail-btn-trust-payment",
		},
		{
			id: "disclosure-request",
			label: "Disclosure Request",
			href: caseDisclosureRequestHref(kase.id),
			isDisabled: noTicket,
			disabledReason: noTicket ? "Add a ticket first." : undefined,
			"data-testid": "cases-detail-btn-disclosure-request",
		},
		{
			id: "disclosure",
			label: "Disclosure",
			href: caseDisclosureHref(kase.id),
			"data-testid": "cases-detail-btn-disclosure",
		},
		{
			id: "sub-contracting",
			label: "Sub Contracting",
			href: caseSubContractingHref(kase.id),
			"data-testid": "cases-detail-btn-sub-contracting",
		},
		isOpen
			? {
					id: "close-file",
					label: "Close File",
					onAction: () => closeReopen.request(kase),
					"data-testid": "cases-detail-btn-close-file",
				}
			: {
					id: "reopen",
					label: "Reopen",
					onAction: () => closeReopen.request(kase),
					"data-testid": "cases-detail-btn-reopen",
				},
	];

	const newTicket = () => ticketDialog.openWith({ ticket: "new" });
	const openTicket = (id: string) => ticketDialog.openWith({ ticket: id });

	return (
		<PageBody data-testid="page-cases-detail">
			<PageHeader
				breadcrumbs={[
					{ label: "Cases", href: "/cases" },
					{ label: String(kase.FileNumber) },
				]}
				more={more}
				moreTestId="cases-detail-btn-more"
				primary={
					<Button
						data-testid="cases-detail-btn-edit"
						onPress={startEdit}
						variant="primary"
					>
						<Pencil
							aria-hidden="true"
							className="-ml-0.5 size-4"
							strokeWidth={1.75}
						/>
						Edit
					</Button>
				}
				secondary={[
					...(isOpen
						? [
								<Button
									aria-label="+ New Ticket"
									data-testid="cases-detail-btn-new-ticket"
									key="ticket"
									onPress={newTicket}
									variant="secondary"
								>
									<Plus
										aria-hidden="true"
										className="-ml-1 size-4"
										strokeWidth={2}
									/>
									New Ticket
								</Button>,
							]
						: []),
					<Button
						data-testid="cases-detail-btn-new-court-date"
						key="court"
						onPress={courtDateDialog.open}
						variant="secondary"
					>
						<Plus aria-hidden="true" className="-ml-1 size-4" strokeWidth={2} />
						New Court Date
					</Button>,
				]}
				status={<Badge tone={isOpen ? "open" : "closed"}>{kase.Status}</Badge>}
				title={
					<>
						<Mono>{kase.FileNumber}</Mono>
						<span className="text-fg-2 ml-3 font-normal">
							{clientName(client)}
						</span>
					</>
				}
			/>
			<div className="flex flex-col gap-6">
				{isOpen ? null : (
					<Banner data-testid="banner-cases-detail-closed" tone="warning">
						{msg("MSG_CASE_E04")}
					</Banner>
				)}
				<SummaryStrip
					data-testid="pnl-cases-detail-summary"
					items={[
						{
							id: "next-court-date",
							label: "Next Court Date",
							icon: <CalendarDays />,
							tone:
								kase["1stApp"] &&
								kase["1stApp"] >= localDate() &&
								kase["1stApp"] <=
									localDate(new Date(Date.now() + 7 * 86_400_000))
									? "warning"
									: "neutral",
							value: kase["1stApp"] ? (
								<>
									{formatDate(kase["1stApp"])}
									{type ? (
										<span className="text-fg-muted text-lead ml-1.5 font-normal">
											({type})
										</span>
									) : null}
								</>
							) : (
								""
							),
							hint:
								[
									formatTime(kase.Time),
									kase.Rm ? `Room ${kase.Rm}` : "",
									lookups.courtName(kase.fkCourtID),
								]
									.filter(Boolean)
									.join(", ") || undefined,
						},
						{
							id: "total-fee",
							label: "Total Fee",
							icon: <Receipt />,
							value: formatMoney(kase.FeeTotal),
							hint: kase.FeeTotal === undefined ? undefined : "Includes HST",
						},
						{
							id: "amount-in-trust",
							label: "Amount in Trust",
							icon: <Landmark />,
							value: formatMoney(money?.inTrust ?? 0),
							hint: money?.hasUnavailable ? "Available funds only" : undefined,
						},
						{
							id: "balance-owing",
							label: "Balance Owing",
							icon: <HandCoins />,
							value: formatMoney(money?.owing ?? 0),
							tone: (money?.owing ?? 0) > 0 ? "danger" : "neutral",
							hint: money?.beforeCap ? "Not yet capped" : undefined,
						},
					]}
				/>
				<InfoPanel
					aria-label="Case details"
					data-testid="pnl-cases-detail-info"
					groups={[
						{
							id: "case",
							title: "Case",
							children: (
								<>
									<DataField label="File #">
										<Mono>{kase.FileNumber}</Mono>
									</DataField>
									<DataField label="Status">
										<Badge tone={isOpen ? "open" : "closed"}>
											{kase.Status}
										</Badge>
									</DataField>
									<DataField label="Date Opened">
										{formatDate(kase.DateOpened)}
									</DataField>
									{kase.FileNumberClosed === undefined ? null : (
										<DataField label="Closed File #">
											<Mono>{kase.FileNumberClosed}</Mono>
										</DataField>
									)}
								</>
							),
						},
						{
							id: "people",
							title: "People",
							children: (
								<>
									<DataField label="Client">
										<Link
											data-testid="cases-detail-link-client"
											href={clientHref(kase.fkClientID)}
										>
											{clientName(client)}
										</Link>
									</DataField>
									<DataField label="Interviewer">
										{lookups.userName(kase.fkInterviewerID)}
									</DataField>
									{client?.CVORNumber ? (
										<DataField label="Authorized Person">
											{client.CVORNumber}
										</DataField>
									) : null}
								</>
							),
						},
						{
							id: "court",
							title: "Court and offence",
							columns: 1,
							children: (
								<>
									<DataField label="Court">
										{lookups.courtName(kase.fkCourtID)}
									</DataField>
									<DataField label="Offence Date">
										{formatDate(kase.TicketDate)}
									</DataField>
								</>
							),
						},
					]}
				/>
				<Tabs
					data-testid="cases-detail-tabs"
					onSelectionChange={(k) => setTab(String(k))}
					selectedKey={tab}
					variant="card"
				>
					<TabList aria-label="Case sections">
						<Tab
							count={tickets.length}
							data-testid="cases-detail-tab-tickets"
							id="tickets"
						>
							Tickets
						</Tab>
						<Tab data-testid="cases-detail-tab-financial" id="financial">
							Financial
						</Tab>
						<Tab
							count={courtRows.length}
							data-testid="cases-detail-tab-court-history"
							id="court-history"
						>
							Court History
						</Tab>
						<Tab
							count={taskRows.length}
							data-testid="cases-detail-tab-tasks"
							id="tasks"
						>
							Tasks
						</Tab>
					</TabList>
					<TabPanel id="tickets">
						<CaseTicketsTable
							caseId={kase.id}
							data-testid="tbl-cases-detail-tickets"
							empty={
								<EmptyState
									action={
										isOpen ? (
											<Button
												aria-label="+ New Ticket"
												data-testid="cases-detail-empty-btn-new-ticket"
												onPress={newTicket}
												variant="secondary"
											>
												<Plus
													aria-hidden="true"
													className="-ml-1 size-4"
													strokeWidth={2}
												/>
												New Ticket
											</Button>
										) : undefined
									}
									data-testid="cases-detail-tickets-empty"
									title="No tickets yet."
								/>
							}
							onOpen={(t) => openTicket(t.id)}
							tickets={tickets}
						/>
					</TabPanel>
					<TabPanel className="p-6" id="financial">
						<CasesFinancial kase={kase} mode="view" />
					</TabPanel>
					<TabPanel id="court-history">
						<DataTable
							aria-label="Court History"
							columns={courtColumns}
							data-testid="tbl-cases-detail-court"
							empty={
								<EmptyState
									data-testid="cases-detail-court-empty"
									title="No court dates yet."
								/>
							}
							getRowId={(c) => c.id}
							rowDataAttrs={(c) => ({
								"data-row": "court-date",
								"data-court-date": c.CourtDate,
							})}
							rows={courtRows}
						/>
					</TabPanel>
					<TabPanel id="tasks">
						<DataTable
							aria-label="Tasks"
							columns={taskColumns}
							data-testid="tbl-cases-detail-tasks"
							empty={
								<EmptyState
									data-testid="cases-detail-tasks-empty"
									title="No tasks yet."
								/>
							}
							getRowId={(t) => t.id}
							onRowAction={(t) => router.push(caseTaskHref(kase.id, t.id))}
							rowDataAttrs={(t) => ({
								"data-row": "task",
								"data-task-id": t.id,
							})}
							rows={taskRows}
						/>
					</TabPanel>
				</Tabs>
			</div>
			<CasesTicketDialog caseRow={kase} />
			<CasesCourtDateDialog caseRow={kase} />
			<CasesCourtHistoryDialog caseRow={kase} />
			<CasesCourtDocumentsDialog caseRow={kase} />
			<CasesHistoryDialog caseRow={kase} />
			{closeReopen.dialog}
		</PageBody>
	);
}
