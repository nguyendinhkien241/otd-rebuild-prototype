"use client";

import { Plus } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { useMemo, useRef, useState } from "react";
import { getCaseTask } from "@/entities/case-task";
import { useTicketBillables } from "@/entities/ticket-billable";
import {
	compareDue,
	hasAutoBillLine,
	isOverdue,
	reopenTask,
	type TaskRow,
	taskDescriptionsHref,
	taskInitialTasksHref,
	taskStatus,
	useAssigneeFilterOptions,
	useDeleteTask,
	useReminders,
	useTaskAnnouncement,
	useTaskRows,
	useTicketOptions,
} from "@/features/tasks-core";
import { formatDateTime, localDate } from "@/shared/lib/format";
import { msg } from "@/shared/lib/messages";
import { useSession } from "@/shared/lib/session";
import { useDialogParam } from "@/shared/lib/use-dialog-param";
import {
	Badge,
	Button,
	Checkbox,
	type Column,
	ComboBox,
	DataTable,
	DateRangePicker,
	type DateValue,
	EmptyState,
	FilterBar,
	Link,
	Mono,
	PageBody,
	PageHeader,
	type PageHeaderMoreItem,
	Select,
	type SortDescriptor,
	StatusTabs,
	toast,
} from "@/shared/ui";
import { TasksCompleteDialog } from "@/widgets/tasks-complete";
import { TasksTaskDialog } from "@/widgets/tasks-task";
import { TasksTransferDialog } from "@/widgets/tasks-transfer";

const PAGE_SIZE = 25; // DataTable default rows per page

type StatusFilter = "all" | "open" | "complete" | "overdue";
type Range = { start: DateValue; end: DateValue };

const VIEW_OPTIONS = [
	{ id: "tasks", label: "Tasks" },
	{ id: "reminders", label: "My reminders" },
];
const REMINDERS_NOTE =
	"Reminders use their own rule: open tasks due today or earlier, assigned to you or to no one.";

/** `/tasks` (SCR-TSK-04): open and overdue tasks of me or everyone, with filters, tabs and a search by description. */
export default function TasksListPage() {
	const router = useRouter();
	const params = useSearchParams();
	const session = useSession();
	const userId = session?.id;
	const isAdmin = session?.role === "ROLE-ADMIN";
	const caseParam = params?.get("case") ?? null;
	const view = params?.get("view") === "reminders" ? "reminders" : "tasks";

	const [assigned, setAssigned] = useState<string | null>(null);
	const [range, setRange] = useState<Range | null>(null);
	const [ticketFilter, setTicketFilter] = useState<string | null>(
		params?.get("ticket") ?? null,
	);
	const [showDeleted, setShowDeleted] = useState(false);
	const [tab, setTab] = useState<StatusFilter>("all");
	const [query, setQuery] = useState("");
	const [sort, setSort] = useState<SortDescriptor>({
		column: "due",
		direction: "ascending",
	});

	const taskDialog = useDialogParam("tasks-task", {
		clear: ["task", "ticket"],
	});
	const completeDialog = useDialogParam("tasks-complete", { clear: ["task"] });
	const transferDialog = useDialogParam("tasks-transfer", { clear: ["from"] });
	const deleter = useDeleteTask();
	const billables = useTicketBillables();

	const assigneeOptions = useAssigneeFilterOptions();
	const ticketOptions = useTicketOptions();
	const everyone = useTaskRows();
	const rows = useTaskRows({ includeDeleted: isAdmin && showDeleted });
	const reminders = useReminders(userId);
	const reminderIds = useMemo(
		() => new Set(reminders.map((r) => r.id)),
		[reminders],
	);

	// REQ-TSK-08 [ĐỀ XUẤT]: from a Case the list is the whole Case, so "Assigned To" starts at Everyone
	const assignedValue = assigned ?? (caseParam ? "all" : (userId ?? "all"));
	const isReminders = view === "reminders";
	const q = query.trim().toLowerCase();

	// a task was just saved: if today's filters would hide it, widen them and say so
	const live = useRef({
		assignedValue,
		isReminders,
		range,
		ticketFilter,
		q,
		tab,
		userId,
		caseParam,
		rows: everyone,
		sortAscending: true,
	});
	live.current = {
		assignedValue,
		isReminders,
		range,
		ticketFilter,
		q,
		tab,
		userId,
		caseParam,
		rows: everyone,
		sortAscending: sort.direction === "ascending",
	};
	useTaskAnnouncement((id) => {
		const t = getCaseTask(id);
		if (!t) return;
		const s = live.current;
		const today = localDate();
		const status = taskStatus(t);
		const hidden: string[] = [];
		if (s.isReminders) {
			const mine = !t.fkUserToID || t.fkUserToID === s.userId;
			if (!(status === "Open" && t.DateDue && t.DateDue <= today && mine)) {
				hidden.push("view");
				// after the dialog's own close has rewritten the URL
				window.setTimeout(() => {
					const p = new URLSearchParams(window.location.search);
					p.delete("view");
					const qs = p.toString();
					router.replace(qs ? `/tasks?${qs}` : "/tasks", { scroll: false });
				}, 150);
			}
		} else {
			if (s.assignedValue !== "all" && t.fkUserToID !== s.assignedValue) {
				hidden.push("assignee");
				setAssigned("all");
			}
			if (
				s.range &&
				(!t.DateDue ||
					t.DateDue < s.range.start.toString() ||
					t.DateDue > s.range.end.toString())
			) {
				hidden.push("due");
				setRange(null);
			}
		}
		if (s.ticketFilter && t.fkTicketID !== s.ticketFilter) {
			hidden.push("ticket");
			setTicketFilter(null);
		}
		if (s.q && !t.TaskDescription.toLowerCase().includes(s.q)) {
			hidden.push("search");
			setQuery("");
		}
		if (s.tab === "complete" && status === "Open") {
			hidden.push("status");
			setTab("all");
		}
		if (s.tab === "open" && status === "Complete") {
			hidden.push("status");
			setTab("all");
		}
		if (s.tab === "overdue" && !isOverdue(t)) {
			hidden.push("status");
			setTab("all");
		}
		// the table pages are not controllable from here: when the task would land beyond page 1 of the widened list,
		// narrow to its ticket instead (the least that puts the new row on screen)
		let narrowed = false;
		if (
			!s.isReminders &&
			!(s.ticketFilter && hidden.includes("ticket") === false)
		) {
			const assignedNow = hidden.includes("assignee") ? "all" : s.assignedValue;
			const rangeNow = hidden.includes("due") ? null : s.range;
			const qNow = hidden.includes("search") ? "" : s.q;
			const ticketNow = hidden.includes("ticket") ? null : s.ticketFilter;
			const before = s.rows.filter((r) => {
				if (r.id === t.id) return false;
				if (s.caseParam && r.ticket.fkTicketFileNumberID !== s.caseParam)
					return false;
				if (ticketNow && r.ticket.id !== ticketNow) return false;
				if (qNow && !r.task.TaskDescription.toLowerCase().includes(qNow))
					return false;
				if (assignedNow !== "all" && r.task.fkUserToID !== assignedNow)
					return false;
				if (rangeNow) {
					const due = r.task.DateDue;
					if (
						!due ||
						due < rangeNow.start.toString() ||
						due > rangeNow.end.toString()
					)
						return false;
				}
				const c = compareDue(r.task, t);
				return s.sortAscending ? c < 0 : c > 0;
			}).length;
			if (before >= PAGE_SIZE && ticketNow !== t.fkTicketID) {
				narrowed = true;
				setTicketFilter(t.fkTicketID);
			}
		}
		if (narrowed)
			return "Showing this ticket's tasks so it is on the first page.";
		if (hidden.length > 0) return "Filters widened to show it.";
		return undefined;
	});

	const filtered = useMemo(
		() =>
			rows.filter((r) => {
				if (caseParam && r.ticket.fkTicketFileNumberID !== caseParam)
					return false;
				if (ticketFilter && r.ticket.id !== ticketFilter) return false;
				if (q && !r.task.TaskDescription.toLowerCase().includes(q))
					return false;
				if (isReminders) return reminderIds.has(r.id);
				if (assignedValue !== "all" && r.task.fkUserToID !== assignedValue)
					return false;
				if (range) {
					const due = r.task.DateDue;
					if (
						!due ||
						due < range.start.toString() ||
						due > range.end.toString()
					)
						return false;
				}
				return true;
			}),
		[
			rows,
			caseParam,
			ticketFilter,
			q,
			isReminders,
			reminderIds,
			assignedValue,
			range,
		],
	);

	const counts = useMemo(
		() => ({
			all: filtered.length,
			open: filtered.filter((r) => r.status === "Open").length,
			complete: filtered.filter((r) => r.status === "Complete").length,
			overdue: filtered.filter((r) => r.overdue).length,
		}),
		[filtered],
	);

	const shown = useMemo(() => {
		const byTab = filtered.filter((r) =>
			tab === "all"
				? true
				: tab === "open"
					? r.status === "Open"
					: tab === "complete"
						? r.status === "Complete"
						: r.overdue,
		);
		const dir = sort.direction === "ascending" ? 1 : -1;
		return [...byTab].sort((a, b) => dir * compareDue(a.task, b.task));
	}, [filtered, tab, sort]);

	const clearFilters = () => {
		setAssigned("all");
		setRange(null);
		setTicketFilter(null);
		setQuery("");
		setTab("all");
		if (isReminders) setView("tasks");
	};

	const setView = (next: string) => {
		const p = new URLSearchParams(params?.toString() ?? "");
		if (next === "reminders") p.set("view", "reminders");
		else p.delete("view");
		const qs = p.toString();
		router.replace(qs ? `/tasks?${qs}` : "/tasks", { scroll: false });
	};

	const hrefOf = (id: string) => {
		const p = new URLSearchParams(params?.toString() ?? "");
		p.set("dialog", "tasks-task");
		p.set("task", id);
		return `/tasks?${p.toString()}`;
	};
	const openTask = (r: TaskRow) => taskDialog.openWith({ task: r.id });
	const newTask = () =>
		taskDialog.openWith(ticketFilter ? { ticket: ticketFilter } : {});

	const caseRow = caseParam
		? everyone.find((r) => r.ticket.fkTicketFileNumberID === caseParam)?.kase
		: undefined;

	const columns: Column<TaskRow>[] = [
		{
			id: "description",
			name: "Description",
			isRowHeader: true,
			wrap: true,
			render: (r) => (
				<span className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
					{r.task.ynDeleted ? (
						<span>{r.task.TaskDescription}</span>
					) : (
						<Link data-testid="tasks-link-description" href={hrefOf(r.id)}>
							{r.task.TaskDescription}
						</Link>
					)}
					{r.task.ynDeleted ? <Badge tone="closed">Deleted</Badge> : null}
				</span>
			),
		},
		{
			id: "ticket",
			name: "Ticket",
			width: 112,
			render: (r) => <Mono>{r.ticket.POT}</Mono>,
		},
		{
			id: "file",
			name: "File",
			width: 80,
			render: (r) =>
				r.kase ? (
					<Link data-testid="tasks-link-file" href={`/cases/${r.kase.id}`}>
						<Mono>{r.kase.FileNumber}</Mono>
					</Link>
				) : null,
		},
		{
			id: "client",
			name: "Client",
			width: 152,
			render: (r) => (
				<Link
					className="block truncate"
					data-testid="tasks-link-client"
					href={`/clients/${r.ticket.fkClientID}`}
				>
					{r.client}
				</Link>
			),
		},
		{
			id: "due",
			name: "Due",
			width: 184,
			allowsSorting: true,
			render: (r) => (
				<span
					className={
						r.overdue ? "text-danger font-medium tabular-nums" : "tabular-nums"
					}
				>
					{r.task.DateDue
						? formatDateTime(
								r.task.TimeDue
									? `${r.task.DateDue}T${r.task.TimeDue}`
									: r.task.DateDue,
							)
						: ""}
				</span>
			),
		},
		{
			id: "assigned-to",
			name: "Assigned To",
			width: 168,
			render: (r) =>
				r.assignee ? (
					<span className="flex min-w-0 items-center gap-2">
						<span className="truncate" title={r.assignee.FullName}>
							{r.assignee.FullName}
						</span>
						{r.assignee.ynIsActive ? null : (
							<Badge tone="closed">Inactive</Badge>
						)}
					</span>
				) : null,
		},
		{
			id: "status",
			name: "Status",
			width: 168,
			render: (r) => (
				<span className="flex items-center gap-2">
					<Badge tone={r.status === "Open" ? "open" : "closed"}>
						{r.status}
					</Badge>
					{r.overdue ? <Badge tone="danger">Overdue</Badge> : null}
				</span>
			),
		},
	];

	const more: PageHeaderMoreItem[] = [
		{
			id: "print",
			label: "Print Case Tasks",
			"data-testid": "tasks-btn-print",
			onAction: () => toast.success("PDF ready"),
		},
		{
			id: "print-by-description",
			label: "Print Case Tasks by description",
			"data-testid": "tasks-btn-print-by-description",
			onAction: () => toast.success("PDF ready"),
		},
		{
			id: "descriptions",
			label: "Task descriptions",
			href: taskDescriptionsHref,
			"data-testid": "tasks-btn-descriptions",
		},
		...(isAdmin
			? [
					{
						id: "initial-tasks",
						label: "Initial Tasks",
						href: taskInitialTasksHref,
						"data-testid": "tasks-btn-initial-tasks",
					},
					{
						id: "transfer",
						label: "Transfer Tasks",
						"data-testid": "tasks-btn-transfer",
						onAction: () => transferDialog.open(),
					},
				]
			: []),
	];

	return (
		<PageBody data-testid="page-tasks-list" fill>
			<PageHeader
				breadcrumbs={
					caseParam
						? [
								{ label: "Cases", href: "/cases" },
								{
									label: caseRow ? String(caseRow.FileNumber) : "Case",
									href: `/cases/${caseParam}`,
								},
							]
						: undefined
				}
				more={more}
				moreTestId="tasks-header-btn-more"
				primary={
					<Button
						data-testid="tasks-btn-new"
						onPress={newTask}
						variant="primary"
					>
						<Plus aria-hidden="true" className="-ml-1 size-4" strokeWidth={2} />
						New Task
					</Button>
				}
				title="Tasks"
			/>
			<FilterBar data-testid="pnl-tasks-filters">
				<Select
					data-testid="select-tasks-view"
					label="View"
					onChange={(k) => k !== null && setView(String(k))}
					options={VIEW_OPTIONS}
					value={view}
				/>
				<Select
					data-testid="select-tasks-assigned-to"
					isDisabled={isReminders}
					label="Assigned To"
					onChange={(k) => setAssigned(k === null ? "all" : String(k))}
					options={assigneeOptions}
					value={assignedValue}
				/>
				<DateRangePicker
					data-testid="input-tasks-due-range"
					isDisabled={isReminders}
					label="Due Date"
					onChange={setRange}
					value={range}
				/>
				<ComboBox
					data-testid="input-tasks-ticket"
					label="Ticket"
					onSelectionChange={(k) =>
						setTicketFilter(k === null ? null : String(k))
					}
					options={ticketOptions}
					placeholder="All tickets"
					selectedKey={ticketFilter}
				/>
			</FilterBar>
			<DataTable
				aria-label="Tasks"
				columns={columns}
				data-testid="tbl-tasks"
				dependencies={[sort, billables]}
				empty={
					<EmptyState
						action={
							everyone.length === 0 ? (
								<Button
									data-testid="tasks-empty-btn-new"
									onPress={newTask}
									variant="secondary"
								>
									<Plus
										aria-hidden="true"
										className="-ml-1 size-4"
										strokeWidth={2}
									/>
									New Task
								</Button>
							) : (
								<Button
									data-testid="tasks-empty-btn-clear"
									onPress={clearFilters}
									variant="secondary"
								>
									Clear filters
								</Button>
							)
						}
						data-testid="tasks-empty"
						title="No tasks match the filters."
					/>
				}
				fillHeight
				getRowId={(r) => r.id}
				onRowAction={(r) => {
					if (!r.task.ynDeleted) openTask(r);
				}}
				onSortChange={setSort}
				rowActions={[
					{
						id: "edit",
						label: "Edit",
						isHidden: (r) => r.task.ynDeleted,
						onAction: openTask,
					},
					{
						id: "complete",
						label: "Complete",
						isHidden: (r) => r.task.ynDeleted || r.status !== "Open",
						onAction: (r) => completeDialog.openWith({ task: r.id }),
					},
					{
						id: "reopen",
						label: "Reopen",
						isHidden: (r) =>
							r.task.ynDeleted || r.status !== "Complete" || !isAdmin,
						onAction: (r) => reopenTask(r.task, userId ?? ""),
					},
					{
						id: "delete",
						label: "Delete Task",
						danger: true,
						isHidden: (r) => r.task.ynDeleted || r.status !== "Open",
						isDisabled: (r) => hasAutoBillLine(r.task, billables),
						disabledReason: () => msg("MSG_TSK_E08"),
						onAction: (r) => deleter.request(r.task),
					},
				]}
				rowDataAttrs={(r) => ({ "data-row": "task", "data-task-id": r.id })}
				rows={shown}
				search={{
					value: query,
					onChange: setQuery,
					searchLabel: "Search description",
					searchPlaceholder: "Search description",
				}}
				sortDescriptor={sort}
				toolbarStart={
					<div className="flex items-end gap-8">
						{isReminders ? (
							<p
								className="text-body text-fg-muted h-control flex items-center"
								data-testid="tasks-reminders-note"
							>
								{REMINDERS_NOTE}
							</p>
						) : (
							<StatusTabs
								aria-label="Status"
								data-testid="tasks-status-tabs"
								items={[
									{ id: "all", label: "All", count: counts.all },
									{ id: "open", label: "Open", count: counts.open },
									{ id: "complete", label: "Complete", count: counts.complete },
									{ id: "overdue", label: "Overdue", count: counts.overdue },
								]}
								onSelectionChange={(id) => setTab(id as StatusFilter)}
								selectedKey={tab}
							/>
						)}
						{isAdmin ? (
							<div className="h-control flex items-center">
								<Checkbox
									data-testid="input-tasks-show-deleted"
									isSelected={showDeleted}
									onChange={setShowDeleted}
								>
									Show deleted
								</Checkbox>
							</div>
						) : null}
					</div>
				}
			/>
			<TasksTaskDialog />
			<TasksCompleteDialog />
			<TasksTransferDialog />
			{deleter.dialog}
		</PageBody>
	);
}
