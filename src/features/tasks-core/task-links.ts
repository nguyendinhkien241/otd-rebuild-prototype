/** Links of the tasks module and the links other modules use to reach it (plan/tasks.md "Luồng"). */

export const tasksHref = "/tasks";

/** "My reminders" view of the task list (BR-TSK-05). */
export const taskRemindersHref = "/tasks?view=reminders";

export const taskDescriptionsHref = "/tasks/descriptions";

export const taskInitialTasksHref = "/tasks/initial-tasks";

export const taskDialogHref = (taskId: string) =>
	`/tasks?dialog=tasks-task&task=${taskId}`;

export const caseHref = (caseId: string) => `/cases/${caseId}`;
