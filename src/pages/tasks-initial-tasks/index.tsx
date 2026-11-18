"use client";

import { Plus } from "lucide-react";
import { useMemo, useState } from "react";
import {
	type InitialTasks,
	InitialTasksTicketTypeLabels,
	InitialTasksTicketTypeValues,
	useInitialTasks,
} from "@/entities/initial-tasks";
import { tasksHref, useDeleteInitialTask } from "@/features/tasks-core";
import { useSession } from "@/shared/lib/session";
import { useDialogParam } from "@/shared/lib/use-dialog-param";
import {
	Button,
	type Column,
	DataTable,
	EmptyState,
	Link,
	NoAccess,
	PageBody,
	PageHeader,
} from "@/shared/ui";
import { TasksInitialTaskDialog } from "@/widgets/tasks-initial-task";

function InitialTasksView() {
	const all = useInitialTasks();
	const dialog = useDialogParam("tasks-initial-task", { clear: ["id"] });
	const deleter = useDeleteInitialTask();
	const [query, setQuery] = useState("");

	const rows = useMemo(
		() =>
			all
				.filter((t) => !t.ynDeleted)
				.sort(
					(a, b) =>
						InitialTasksTicketTypeValues.indexOf(a.TicketType) -
							InitialTasksTicketTypeValues.indexOf(b.TicketType) ||
						a.TaskDescription.localeCompare(b.TaskDescription),
				),
		[all],
	);
	const q = query.trim().toLowerCase();
	const shown = rows.filter(
		(t) =>
			!q ||
			t.TaskDescription.toLowerCase().includes(q) ||
			InitialTasksTicketTypeLabels[t.TicketType].toLowerCase().includes(q),
	);
	const open = (t: InitialTasks) => dialog.openWith({ id: t.id });
	const create = () => dialog.openWith({ id: "new" });

	const columns: Column<InitialTasks>[] = [
		{
			id: "ticket-part",
			name: "Ticket Part",
			width: 160,
			render: (t) => InitialTasksTicketTypeLabels[t.TicketType],
		},
		{
			id: "description",
			name: "Description",
			isRowHeader: true,
			wrap: true,
			render: (t) => (
				<Link
					data-testid="tasks-initial-link-description"
					href={`/tasks/initial-tasks?dialog=tasks-initial-task&id=${t.id}`}
				>
					{t.TaskDescription}
				</Link>
			),
		},
		{
			id: "number-of-days",
			name: "Number of Days",
			width: 160,
			align: "right",
			render: (t) => t.NumberDays,
		},
	];

	return (
		<PageBody data-testid="page-tasks-initial-tasks" fill>
			<PageHeader
				breadcrumbs={[
					{ label: "Tasks", href: tasksHref },
					{ label: "Initial Tasks" },
				]}
				primary={
					<Button
						data-testid="tasks-initial-btn-new"
						onPress={create}
						variant="primary"
					>
						<Plus aria-hidden="true" className="-ml-1 size-4" strokeWidth={2} />
						New Initial Task
					</Button>
				}
				title="Initial Tasks"
			/>
			<DataTable
				aria-label="Initial tasks"
				columns={columns}
				data-testid="tbl-tasks-initial"
				empty={
					rows.length === 0 ? (
						<EmptyState
							action={
								<Button
									data-testid="tasks-initial-empty-btn-new"
									onPress={create}
									variant="secondary"
								>
									<Plus
										aria-hidden="true"
										className="-ml-1 size-4"
										strokeWidth={2}
									/>
									New Initial Task
								</Button>
							}
							data-testid="tasks-initial-empty"
							title="No initial tasks yet."
						/>
					) : (
						<EmptyState
							data-testid="tasks-initial-empty"
							title="No initial tasks match."
						/>
					)
				}
				fillHeight
				getRowId={(t) => t.id}
				onRowAction={open}
				rowActions={[
					{ id: "edit", label: "Edit", onAction: open },
					{
						id: "delete",
						label: "Delete",
						danger: true,
						onAction: (t) => deleter.request(t),
					},
				]}
				rowDataAttrs={(t) => ({
					"data-row": "initial-task",
					"data-initial-task-id": t.id,
				})}
				rows={shown}
				search={{
					value: query,
					onChange: setQuery,
					searchLabel: "Search",
					searchPlaceholder: "Search",
				}}
			/>
			<TasksInitialTaskDialog />
			{deleter.dialog}
		</PageBody>
	);
}

/** `/tasks/initial-tasks` (ROLE-ADMIN): the templates that create a ticket's first tasks (REQ-TSK-10). */
export default function TasksInitialTasksPage() {
	const role = useSession()?.role;
	if (role !== "ROLE-ADMIN")
		return (
			<PageBody data-testid="page-tasks-initial-tasks">
				<PageHeader title="Initial Tasks" />
				<NoAccess backHref={tasksHref} backLabel="Back to Tasks" />
			</PageBody>
		);
	return <InitialTasksView />;
}
