"use client";

import { Plus } from "lucide-react";
import { useMemo, useState } from "react";
import { useBillableItems } from "@/entities/billable-item";
import {
	type CaseTaskDescription,
	updateCaseTaskDescription,
	useCaseTaskDescriptions,
} from "@/entities/case-task-description";
import { useUsers } from "@/entities/user";
import { tasksHref, useDeleteDescription } from "@/features/tasks-core";
import { useDialogParam } from "@/shared/lib/use-dialog-param";
import {
	Badge,
	Button,
	type Column,
	DataTable,
	EmptyState,
	Link,
	MoneyCell,
	PageBody,
	PageHeader,
	StatusTabs,
	toast,
} from "@/shared/ui";
import { TasksDescriptionDialog } from "@/widgets/tasks-description";

type StatusFilter = "all" | "active" | "inactive";

/** `/tasks/descriptions`: the catalog of task descriptions with their Billable Item and default user (REQ-TSK-09). */
export default function TasksDescriptionsPage() {
	const all = useCaseTaskDescriptions();
	const items = useBillableItems();
	const users = useUsers();
	const dialog = useDialogParam("tasks-description", { clear: ["id"] });
	const deleter = useDeleteDescription();
	const [tab, setTab] = useState<StatusFilter>("all");
	const [query, setQuery] = useState("");

	const rows = useMemo(
		() =>
			all
				.filter((d) => !d.ynDeleted)
				.sort((a, b) =>
					a.CaseTaskDescription.localeCompare(b.CaseTaskDescription),
				),
		[all],
	);
	const q = query.trim().toLowerCase();
	const searched = useMemo(
		() =>
			rows.filter((d) => !q || d.CaseTaskDescription.toLowerCase().includes(q)),
		[rows, q],
	);
	const counts = {
		all: searched.length,
		active: searched.filter((d) => d.ynActive).length,
		inactive: searched.filter((d) => !d.ynActive).length,
	};
	const shown = searched.filter((d) =>
		tab === "all" ? true : tab === "active" ? d.ynActive : !d.ynActive,
	);

	const itemLabel = (d: CaseTaskDescription) => {
		const item = items.find((i) => i.id === d.fkBillableDescriptionID);
		return item?.Description ?? "";
	};
	const itemPrice = (d: CaseTaskDescription) =>
		items.find((i) => i.id === d.fkBillableDescriptionID)?.FlatRate;
	const open = (d: CaseTaskDescription) => dialog.openWith({ id: d.id });
	const create = () => dialog.openWith({ id: "new" });

	const columns: Column<CaseTaskDescription>[] = [
		{
			id: "description",
			name: "Description",
			isRowHeader: true,
			wrap: true,
			render: (d) => (
				<Link
					data-testid="tasks-descriptions-link-description"
					href={`/tasks/descriptions?dialog=tasks-description&id=${d.id}`}
				>
					{d.CaseTaskDescription}
				</Link>
			),
		},
		{
			id: "billable-item",
			name: "Billable Item",
			width: 260,
			render: itemLabel,
		},
		{
			id: "fixed-price",
			name: "Fixed Price",
			width: 128,
			align: "right",
			render: (d) => <MoneyCell value={itemPrice(d)} />,
		},
		{
			id: "default-user",
			name: "Default User",
			width: 192,
			render: (d) =>
				users.find((u) => u.id === d.fkDefaultUserID)?.FullName ?? "",
		},
		{
			id: "status",
			name: "Status",
			width: 112,
			render: (d) => (
				<Badge tone={d.ynActive ? "open" : "closed"}>
					{d.ynActive ? "Active" : "Inactive"}
				</Badge>
			),
		},
	];

	return (
		<PageBody data-testid="page-tasks-descriptions" fill>
			<PageHeader
				breadcrumbs={[
					{ label: "Tasks", href: tasksHref },
					{ label: "Task descriptions" },
				]}
				primary={
					<Button
						data-testid="tasks-descriptions-btn-new"
						onPress={create}
						variant="primary"
					>
						<Plus aria-hidden="true" className="-ml-1 size-4" strokeWidth={2} />
						New Description
					</Button>
				}
				title="Task Descriptions"
			/>
			<DataTable
				aria-label="Task descriptions"
				columns={columns}
				data-testid="tbl-tasks-descriptions"
				empty={
					rows.length === 0 ? (
						<EmptyState
							action={
								<Button
									data-testid="tasks-descriptions-empty-btn-new"
									onPress={create}
									variant="secondary"
								>
									<Plus
										aria-hidden="true"
										className="-ml-1 size-4"
										strokeWidth={2}
									/>
									New Description
								</Button>
							}
							data-testid="tasks-descriptions-empty"
							title="No task descriptions yet."
						/>
					) : (
						<EmptyState
							data-testid="tasks-descriptions-empty"
							title="No task descriptions match."
						/>
					)
				}
				fillHeight
				getRowId={(d) => d.id}
				onRowAction={open}
				rowActions={[
					{ id: "edit", label: "Edit", onAction: open },
					{
						id: "deactivate",
						label: "Deactivate",
						isHidden: (d) => !d.ynActive,
						onAction: (d) => {
							updateCaseTaskDescription(d.id, { ynActive: false });
							toast.success("Description deactivated");
						},
					},
					{
						id: "activate",
						label: "Activate",
						isHidden: (d) => d.ynActive,
						onAction: (d) => {
							updateCaseTaskDescription(d.id, { ynActive: true });
							toast.success("Description activated");
						},
					},
					{
						id: "delete",
						label: "Delete",
						danger: true,
						isDisabled: (d) => Boolean(deleter.blockerMessage(d)),
						disabledReason: (d) => deleter.blockerMessage(d) ?? "",
						onAction: (d) => deleter.request(d),
					},
				]}
				rowDataAttrs={(d) => ({
					"data-row": "task-description",
					"data-description-id": d.id,
				})}
				rows={shown}
				search={{
					value: query,
					onChange: setQuery,
					searchLabel: "Search",
					searchPlaceholder: "Search",
				}}
				toolbarStart={
					<StatusTabs
						aria-label="Status"
						data-testid="tasks-descriptions-status-tabs"
						items={[
							{ id: "all", label: "All", count: counts.all },
							{ id: "active", label: "Active", count: counts.active },
							{ id: "inactive", label: "Inactive", count: counts.inactive },
						]}
						onSelectionChange={(id) => setTab(id as StatusFilter)}
						selectedKey={tab}
					/>
				}
			/>
			<TasksDescriptionDialog />
			{deleter.dialog}
		</PageBody>
	);
}
