"use client";

import { useMemo } from "react";
import { type Case, useCases } from "@/entities/case";
import { type CaseTask, useCaseTasks } from "@/entities/case-task";
import { type Client, clientTableName, useClients } from "@/entities/client";
import { type Ticket, useTickets } from "@/entities/ticket";
import { type User, useUsers } from "@/entities/user";
import { localDate } from "@/shared/lib/format";

export type TaskStatus = "Open" | "Complete";

/** Open when `DateCompleted` is empty, Complete when it has a value (REQ-TSK-03). */
export function taskStatus(task: Pick<CaseTask, "DateCompleted">): TaskStatus {
	return task.DateCompleted ? "Complete" : "Open";
}

/** "Overdue" is a label, not a status (D-TSK-02): an Open task whose `DateDue` is before today. */
export function isOverdue(
	task: Pick<CaseTask, "DateCompleted" | "DateDue">,
	today: string = localDate(),
): boolean {
	const due = task.DateDue;
	return taskStatus(task) === "Open" && due !== undefined && due < today;
}

export function personName(
	c: Pick<Client, "FirstName" | "Lastname"> | undefined,
): string {
	if (!c) return "";
	return [c.FirstName, c.Lastname].filter(Boolean).join(" ");
}

/** One row of the task list: the task with the records the list and the dialogs show next to it. */
export interface TaskRow {
	id: string;
	task: CaseTask;
	ticket: Ticket;
	kase: Case | undefined;
	client: string;
	assignee: User | undefined;
	status: TaskStatus;
	overdue: boolean;
}

/** Tasks that may be shown (BR-TSK-11): not deleted and on a ticket that is not deleted.
 *  `includeDeleted` (Show deleted, ROLE-ADMIN) adds soft-deleted tasks of tickets that are not deleted. */
export function useTaskRows(
	options: { includeDeleted?: boolean } = {},
): TaskRow[] {
	const tasks = useCaseTasks();
	const tickets = useTickets();
	const cases = useCases();
	const clients = useClients();
	const users = useUsers();
	const includeDeleted = Boolean(options.includeDeleted);
	return useMemo(() => {
		const today = localDate();
		const ticketById = new Map(tickets.map((t) => [t.id, t]));
		const caseById = new Map(cases.map((c) => [c.id, c]));
		const clientById = new Map(clients.map((c) => [c.id, c]));
		const userById = new Map(users.map((u) => [u.id, u]));
		const rows: TaskRow[] = [];
		for (const task of tasks) {
			if (task.ynDeleted && !includeDeleted) continue;
			const ticket = ticketById.get(task.fkTicketID);
			if (!ticket || ticket.ynDeleted) continue;
			rows.push({
				id: task.id,
				task,
				ticket,
				kase: caseById.get(ticket.fkTicketFileNumberID),
				client: clientTableName(clientById.get(ticket.fkClientID)),
				assignee: task.fkUserToID ? userById.get(task.fkUserToID) : undefined,
				status: taskStatus(task),
				overdue: isOverdue(task, today),
			});
		}
		return rows;
	}, [tasks, tickets, cases, clients, users, includeDeleted]);
}

/** My reminders (BR-TSK-05): Open, not deleted, ticket not deleted, `DateDue` not after today,
 *  assigned to the user or to nobody. The home block "My tasks" counts exactly this set. */
export function useReminders(userId: string | undefined): TaskRow[] {
	const rows = useTaskRows();
	return useMemo(() => {
		if (!userId) return [];
		const today = localDate();
		return rows.filter((r) => {
			const due = r.task.DateDue;
			return (
				r.status === "Open" &&
				due !== undefined &&
				due <= today &&
				(!r.task.fkUserToID || r.task.fkUserToID === userId)
			);
		});
	}, [rows, userId]);
}

/** Order of the list: `DateDue`, then `TimeDue`; tasks without a due date last. */
export function compareDue(a: CaseTask, b: CaseTask): number {
	const byDate = (a.DateDue ?? "9999").localeCompare(b.DateDue ?? "9999");
	if (byDate !== 0) return byDate;
	return (a.TimeDue ?? "").localeCompare(b.TimeDue ?? "");
}
