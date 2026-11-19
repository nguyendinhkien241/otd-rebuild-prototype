"use client";

import { ListChecks } from "lucide-react";
import { useMemo } from "react";
import {
	compareDue,
	taskRemindersHref,
	useReminders,
	useTaskRows,
} from "@/features/tasks-core";
import { localDate } from "@/shared/lib/format";
import { useSession } from "@/shared/lib/session";
import { CountChip, SegmentBar, TodayCard, TodayLine } from "@/shared/ui";

export { taskRemindersHref };

/** The task list's "My reminders" set of the signed-in user (REQ-TSK-08, BR-TSK-05); `overdue` marks the late ones. */
export function useMyReminders() {
	return useReminders(useSession()?.id);
}

/** Home block "My tasks" (REQ-TSK-08, BR-TSK-05): the count is exactly the task list's "My reminders" set.
 *  The bar splits the user's Open tasks (assigned to them or to nobody, the scope of BR-TSK-05 without its date
 *  limit) by `CaseTask.DateDue`: overdue (D-TSK-02), due today, later, no due date. */
export function TasksTodayMine() {
	const userId = useSession()?.id;
	const reminders = useReminders(userId);
	const rows = useTaskRows();
	const today = localDate();
	const overdue = reminders.filter((r) => r.overdue).length;
	const split = useMemo(() => {
		const mine = rows.filter(
			(r) =>
				r.status === "Open" &&
				userId !== undefined &&
				(!r.task.fkUserToID || r.task.fkUserToID === userId),
		);
		return {
			overdue: mine.filter((r) => r.overdue).length,
			today: mine.filter((r) => r.task.DateDue === today).length,
			later: mine.filter((r) => r.task.DateDue && r.task.DateDue > today)
				.length,
			none: mine.filter((r) => !r.task.DateDue).length,
		};
	}, [rows, userId, today]);
	const next = [...reminders]
		.sort((a, b) => compareDue(a.task, b.task))
		.slice(0, 3);
	return (
		<TodayCard
			aside={
				overdue > 0 ? (
					<CountChip count={overdue} size="md" suffix="overdue" tone="danger" />
				) : null
			}
			caption="due today or earlier"
			count={reminders.length}
			data-testid="card-tasks-my-tasks"
			href={taskRemindersHref}
			icon={<ListChecks strokeWidth={1.75} />}
			linkLabel="Open my tasks"
			title="My tasks"
			tone={overdue > 0 ? "danger" : "brand"}
		>
			<div className="mb-2">
				<SegmentBar
					aria-label="My open tasks by due date"
					data-testid="card-tasks-my-tasks-split"
					segments={[
						{
							id: "overdue",
							label: "Overdue",
							value: split.overdue,
							tone: "danger",
						},
						{
							id: "today",
							label: "Due today",
							value: split.today,
							tone: "warning",
						},
						{ id: "later", label: "Later", value: split.later, tone: "brand" },
						{
							id: "none",
							label: "No due date",
							value: split.none,
							tone: "neutral",
						},
					]}
				/>
				<p
					className="text-caption text-fg-muted mt-1.5"
					data-testid="card-tasks-my-tasks-scope"
				>
					All open tasks assigned to you or unassigned, by due date.
				</p>
			</div>
			{next.map((r) => (
				<TodayLine
					aside={
						r.overdue ? "Overdue" : r.task.DateDue === today ? "Today" : ""
					}
					asideTone={r.overdue ? "danger" : "muted"}
					key={r.id}
				>
					{`${r.task.TaskDescription}, ${r.ticket.POT}`}
				</TodayLine>
			))}
		</TodayCard>
	);
}
