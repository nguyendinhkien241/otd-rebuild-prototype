"use client";

import {
	compareDue,
	taskRemindersHref,
	useReminders,
} from "@/features/tasks-core";
import { localDate } from "@/shared/lib/format";
import { useSession } from "@/shared/lib/session";
import { TodayCard, TodayLine } from "@/shared/ui";

/** Home block "My tasks" (REQ-TSK-08, BR-TSK-05): the count is exactly the task list's "My reminders" set. */
export function TasksTodayMine() {
	const reminders = useReminders(useSession()?.id);
	const today = localDate();
	const overdue = reminders.filter((r) => r.overdue).length;
	const next = [...reminders]
		.sort((a, b) => compareDue(a.task, b.task))
		.slice(0, overdue > 0 ? 4 : 5);
	return (
		<TodayCard
			count={reminders.length}
			data-testid="card-tasks-my-tasks"
			href={taskRemindersHref}
			linkLabel="Open my tasks"
			title="My tasks"
			tone={overdue > 0 ? "danger" : "default"}
		>
			{overdue > 0 ? <TodayLine aside={overdue}>Overdue</TodayLine> : null}
			{next.map((r) => (
				<TodayLine
					aside={
						r.overdue ? "Overdue" : r.task.DateDue === today ? "Today" : ""
					}
					key={r.id}
				>
					{`${r.task.TaskDescription}, ${r.ticket.POT}`}
				</TodayLine>
			))}
		</TodayCard>
	);
}
