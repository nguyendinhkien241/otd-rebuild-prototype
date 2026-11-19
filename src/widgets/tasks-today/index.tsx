"use client";

import { ListChecks } from "lucide-react";
import {
	compareDue,
	taskRemindersHref,
	useReminders,
} from "@/features/tasks-core";
import { localDate } from "@/shared/lib/format";
import { useSession } from "@/shared/lib/session";
import { TodayCard, TodayLine } from "@/shared/ui";

export { taskRemindersHref };

/** The task list's "My reminders" set of the signed-in user (REQ-TSK-08, BR-TSK-05); `overdue` marks the late ones. */
export function useMyReminders() {
	return useReminders(useSession()?.id);
}

/** Home block "My tasks" (REQ-TSK-08, BR-TSK-05): the count is exactly the task list's "My reminders" set. */
export function TasksTodayMine() {
	const reminders = useMyReminders();
	const today = localDate();
	const overdue = reminders.filter((r) => r.overdue).length;
	const next = [...reminders].sort((a, b) => compareDue(a.task, b.task)).slice(0, 5);
	return (
		<TodayCard
			count={reminders.length}
			data-testid="card-tasks-my-tasks"
			href={taskRemindersHref}
			icon={<ListChecks strokeWidth={1.75} />}
			linkLabel="Open my tasks"
			subtitle={overdue > 0 ? `${overdue} overdue` : "Due today or earlier"}
			title="My tasks"
			tone={overdue > 0 ? "danger" : "default"}
		>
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
