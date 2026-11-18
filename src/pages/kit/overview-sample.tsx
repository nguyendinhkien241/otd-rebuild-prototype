"use client";

import { parseDate } from "@internationalized/date";
import { CalendarClock, Pencil } from "lucide-react";
import { useState } from "react";
import { formatTime } from "@/shared/lib/format";
import { msg } from "@/shared/lib/messages";
import { useEditParam } from "@/shared/lib/use-edit-param";
import {
	Badge,
	Banner,
	Button,
	type Column,
	ComboBox,
	DataField,
	DataTable,
	DateCell,
	DatePicker,
	EmptyState,
	FieldSpan,
	FormFooter,
	FormSection,
	InfoPanel,
	Link,
	Mono,
	PageHeader,
	ReadOnlyField,
	RequiredNote,
	Select,
	SummaryStrip,
	Tab,
	TabList,
	TabPanel,
	Tabs,
	TextField,
	toast,
} from "@/shared/ui";
import {
	CLIENT_OPTIONS,
	COURT_OPTIONS,
	isOverdue,
	KIT_COURT_DATES,
	KIT_TASKS,
	KIT_TICKETS,
	type KitCourtDate,
	type KitTask,
	type KitTicket,
	OFFICES,
	STAFF,
} from "./sample";
import { KitSection, PatternNote } from "./section";

const ticketColumns: Column<KitTicket>[] = [
	{
		id: "pot",
		name: "POT #",
		width: 136,
		isRowHeader: true,
		render: (t) => (
			<Link data-testid="kit-overview-link-ticket" href="/_kit#kit-overview">
				<Mono>{t.pot}</Mono>
			</Link>
		),
	},
	{ id: "part", name: "Part", width: 88, render: (t) => t.part },
	{
		id: "section",
		name: "Offence Section",
		width: 152,
		render: (t) => t.section,
	},
	{
		id: "wording",
		name: "Offence Wording",
		wrap: true,
		render: (t) => t.wording,
	},
	{
		id: "disposition",
		name: "Disposition",
		width: 152,
		render: (t) => t.disposition,
	},
];

const courtColumns: Column<KitCourtDate>[] = [
	{
		id: "date",
		name: "Court Date",
		width: 160,
		isRowHeader: true,
		render: (c) => <DateCell value={c.date} />,
	},
	{ id: "time", name: "Time", width: 112, render: (c) => formatTime(c.time) },
	{ id: "room", name: "Room", width: 96, render: (c) => c.room },
	{ id: "type", name: "Appearance Type", render: (c) => c.type },
];

const taskColumns: Column<KitTask>[] = [
	{ id: "title", name: "Task", isRowHeader: true, render: (t) => t.title },
	{
		id: "due",
		name: "Due Date",
		width: 160,
		render: (t) => (
			<DateCell overdue={!t.done && isOverdue(t.due)} value={t.due} />
		),
	},
	{
		id: "assignee",
		name: "Assigned To",
		width: 200,
		render: (t) => t.assignee,
	},
	{
		id: "status",
		name: "Status",
		width: 104,
		render: (t) => (
			<Badge tone={t.done ? "closed" : "open"}>
				{t.done ? "Done" : "Open"}
			</Badge>
		),
	},
];

function OverviewView({ onEdit }: { onEdit: () => void }) {
	const [tab, setTab] = useState("tickets");
	return (
		<>
			<PageHeader
				breadcrumbs={[
					{ label: "Cases", href: "/_kit#kit-list" },
					{ label: "24117" },
				]}
				className="pt-0"
				more={[
					{
						id: "history",
						label: "History",
						"data-testid": "kit-overview-btn-history",
						onAction: () => {},
					},
					{
						id: "letters",
						label: "Letters",
						"data-testid": "kit-overview-btn-letters",
						onAction: () => {},
					},
					{
						id: "close",
						label: "Close File",
						"data-testid": "kit-overview-btn-close",
						isDisabled: true,
						disabledReason: "Every ticket needs a disposition first.",
					},
				]}
				moreTestId="kit-overview-btn-more"
				primary={
					<Button
						data-testid="kit-overview-btn-edit"
						onPress={onEdit}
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
					<Button
						data-testid="kit-overview-btn-new-court-date"
						key="court"
						variant="secondary"
					>
						<CalendarClock
							aria-hidden="true"
							className="text-fg-muted -ml-0.5 size-4"
							strokeWidth={1.75}
						/>
						New Court Date
					</Button>,
					<Button
						data-testid="kit-overview-btn-new-ticket"
						key="ticket"
						variant="secondary"
					>
						New Ticket
					</Button>,
				]}
				status={<Badge tone="open">Open</Badge>}
				title={
					<>
						<Mono>24117</Mono>
						<span className="text-fg-2 ml-3 font-normal">Priya Raman</span>
					</>
				}
			/>
			<div className="flex flex-col gap-6">
				<Banner
					action={
						<Button
							data-testid="kit-overview-btn-trust"
							size="sm"
							variant="secondary"
						>
							View trust ledger
						</Button>
					}
					data-testid="banner-kit-overview-trust"
					tone="warning"
				>
					{msg("MSG_GLOBAL_W01")}
				</Banner>
				<SummaryStrip
					data-testid="pnl-kit-overview-summary"
					items={[
						{
							id: "next-court-date",
							label: "Next Court Date",
							value: (
								<>
									Nov 24, 2026{" "}
									<span className="text-fg-muted text-lead font-normal">
										(F/A)
									</span>
								</>
							),
							hint: "9:00 AM, Room 4A, Toronto Old City Hall. Bring the client's licence abstract and the officer's notes.",
						},
						{
							id: "total-fee",
							label: "Total Fee",
							value: "$1,356.00",
							hint: "Includes HST",
						},
						{ id: "trust", label: "Amount in Trust", value: "$750.00" },
						{
							id: "owing",
							label: "Balance Owing",
							value: "$428.50",
							tone: "danger",
						},
					]}
				/>
				<InfoPanel
					aria-label="Case details"
					data-testid="pnl-kit-overview-details"
					groups={[
						{
							id: "case",
							title: "Case",
							children: (
								<>
									<DataField label="File #">
										<Mono>24117</Mono>
									</DataField>
									<DataField label="Status">Open</DataField>
									<DataField label="Date Opened">Oct 22, 2026</DataField>
									<DataField label="Office">Toronto Downtown</DataField>
									<DataField label="Closed File #">{null}</DataField>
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
											data-testid="kit-overview-link-client"
											href="/_kit#kit-overview"
										>
											Priya Raman
										</Link>
									</DataField>
									<DataField label="Authorized Person">Hassan Chen</DataField>
									<DataField label="Interviewer">Karen Whitfield</DataField>
								</>
							),
						},
						{
							id: "court",
							title: "Court and offence",
							columns: 1,
							children: (
								<>
									<DataField label="Court">Toronto Old City Hall</DataField>
									<DataField label="Offence Date">Sep 15, 2026</DataField>
								</>
							),
						},
					]}
				/>
				<Tabs
					data-testid="kit-overview-tabs"
					onSelectionChange={(k) => setTab(String(k))}
					selectedKey={tab}
					variant="card"
				>
					<TabList aria-label="Case sections">
						<Tab
							count={KIT_TICKETS.length}
							data-testid="kit-overview-tab-tickets"
							id="tickets"
						>
							Tickets
						</Tab>
						<Tab
							count={KIT_COURT_DATES.length}
							data-testid="kit-overview-tab-court-history"
							id="court-history"
						>
							Court History
						</Tab>
						<Tab
							count={KIT_TASKS.length}
							data-testid="kit-overview-tab-tasks"
							id="tasks"
						>
							Tasks
						</Tab>
						<Tab data-testid="kit-overview-tab-financial" id="financial">
							Financial
						</Tab>
					</TabList>
					<TabPanel id="tickets">
						<DataTable
							aria-label="Tickets"
							columns={ticketColumns}
							data-testid="tbl-kit-overview-tickets"
							getRowId={(t) => t.id}
							rowDataAttrs={(t) => ({
								"data-row": "ticket",
								"data-pot": t.pot,
							})}
							rows={KIT_TICKETS}
						/>
					</TabPanel>
					<TabPanel id="court-history">
						<DataTable
							aria-label="Court History"
							columns={courtColumns}
							data-testid="tbl-kit-overview-court"
							getRowId={(c) => c.id}
							rowDataAttrs={(c) => ({
								"data-row": "court-date",
								"data-court-date": c.date,
							})}
							rows={KIT_COURT_DATES}
						/>
					</TabPanel>
					<TabPanel id="tasks">
						<DataTable
							aria-label="Tasks"
							columns={taskColumns}
							data-testid="tbl-kit-overview-tasks"
							getRowId={(t) => t.id}
							rowDataAttrs={(t) => ({
								"data-row": "task",
								"data-task-id": t.id,
							})}
							rows={KIT_TASKS}
						/>
					</TabPanel>
					<TabPanel id="financial">
						<EmptyState
							data-testid="kit-overview-financial-empty"
							title="No invoices on this case yet."
						/>
					</TabPanel>
				</Tabs>
			</div>
		</>
	);
}

function OverviewEdit({ onDone }: { onDone: () => void }) {
	return (
		<>
			<PageHeader
				breadcrumbs={[
					{ label: "Cases", href: "/_kit#kit-list" },
					{ label: "24117" },
				]}
				className="pt-0"
				status={<Badge tone="open">Open</Badge>}
				title={
					<>
						Edit <Mono>24117</Mono>
						<span className="text-fg-2 ml-3 font-normal">Priya Raman</span>
					</>
				}
			/>
			<form
				noValidate
				onSubmit={(e) => {
					e.preventDefault();
					toast.success("Case 24117 saved");
					onDone();
				}}
			>
				<div className="max-w-5xl">
					<RequiredNote />
					<FormSection title="Case">
						<FieldSpan span={2}>
							<ReadOnlyField label="File #" mono>
								24117
							</ReadOnlyField>
						</FieldSpan>
						<FieldSpan span={2}>
							<Select
								data-testid="input-kit-overview-office"
								defaultValue="off-1"
								isRequired
								label="Office"
								options={OFFICES}
							/>
						</FieldSpan>
						<FieldSpan span={2}>
							<DatePicker
								data-testid="input-kit-overview-date-opened"
								defaultValue={parseDate("2026-10-22")}
								isRequired
								label="Date Opened"
							/>
						</FieldSpan>
					</FormSection>
					<FormSection title="People">
						<FieldSpan span={3}>
							<ComboBox
								data-testid="input-kit-overview-client"
								defaultSelectedKey="cli-1"
								isRequired
								label="Client"
								options={CLIENT_OPTIONS}
							/>
						</FieldSpan>
						<FieldSpan span={3}>
							<TextField
								data-testid="input-kit-overview-authorized"
								defaultValue="Hassan Chen"
								label="Authorized Person"
							/>
						</FieldSpan>
						<FieldSpan span={3}>
							<Select
								data-testid="input-kit-overview-interviewer"
								defaultValue="usr-0002"
								label="Interviewer"
								options={STAFF}
							/>
						</FieldSpan>
					</FormSection>
					<FormSection title="Court and offence">
						<FieldSpan span={4}>
							<ComboBox
								data-testid="input-kit-overview-court"
								defaultSelectedKey="court-1"
								isRequired
								label="Court"
								options={COURT_OPTIONS}
							/>
						</FieldSpan>
						<FieldSpan span={2}>
							<DatePicker
								data-testid="input-kit-overview-offence-date"
								defaultValue={parseDate("2026-09-15")}
								label="Offence Date"
							/>
						</FieldSpan>
						<FieldSpan span={6}>
							<TextField
								data-testid="input-kit-overview-notes"
								label="Case Notes"
								multiline
							/>
						</FieldSpan>
					</FormSection>
				</div>
				<FormFooter
					deleteDisabledReason="A case with tickets cannot be deleted."
					isDeleteDisabled
					onCancel={onDone}
					onDelete={() => {}}
					scope="kit-overview"
				/>
			</form>
		</>
	);
}

/** Pattern "Tổng quan thực thể" (layout of direction C, look of B), view mode and edit mode (`/_kit?edit=1`). */
export function KitOverviewSample() {
	const { isEditing, startEdit, stopEdit } = useEditParam();
	return (
		<KitSection
			id="kit-overview"
			note="Pattern: entity overview, view first and edit after. Breadcrumb, header (status, 1 primary, 2 secondary, ⋯), warning banner, then 1px bordered cards: four summary cards, one card of read-only groups divided by vertical hairlines, one card of child lists in tabs. Lists and forms elsewhere stay without cards. Edit opens the form in place (?edit=1); Save in the footer is the primary."
			title="Overview pattern"
		>
			<PatternNote>Sample page{isEditing ? " (edit mode)" : ""}</PatternNote>
			{isEditing ? (
				<OverviewEdit onDone={stopEdit} />
			) : (
				<OverviewView onEdit={startEdit} />
			)}
		</KitSection>
	);
}
