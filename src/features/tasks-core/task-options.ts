"use client";

import { useMemo } from "react";
import { useCases } from "@/entities/case";
import {
	type CaseTaskDescription,
	useCaseTaskDescriptions,
} from "@/entities/case-task-description";
import { useClients } from "@/entities/client";
import { useTickets } from "@/entities/ticket";
import { useUsers } from "@/entities/user";
import type { SelectOption } from "@/shared/ui";
import { personName } from "./task-queries";

const NO_EXTRA: SelectOption[] = [];

/** Active users, plus `keepId` even when that user is inactive (EC-TSK-03): the current value must stay visible.
 *  `extra` options (e.g. "Unassigned") come first; pass a stable array. */
export function useUserOptions(
	keepId?: string | null,
	extra: SelectOption[] = NO_EXTRA,
): SelectOption[] {
	const users = useUsers();
	return useMemo(
		() => [
			...extra,
			...users
				.filter((u) => u.ynIsActive || u.id === keepId)
				.map((u) => ({
					id: u.id,
					label: u.ynIsActive ? u.FullName : `${u.FullName} (Inactive)`,
				})),
		],
		[users, keepId, extra],
	);
}

/** Every user that owns a task or may own one, for the "Assigned To" filter: inactive users get "(Inactive)". */
export function useAssigneeFilterOptions(): SelectOption[] {
	const users = useUsers();
	return useMemo(
		() => [
			{ id: "all", label: "Everyone" },
			...users.map((u) => ({
				id: u.id,
				label: u.ynIsActive ? u.FullName : `${u.FullName} (Inactive)`,
			})),
		],
		[users],
	);
}

/** Descriptions of the catalog that can be picked: not deleted and active. */
export function useActiveDescriptions(): CaseTaskDescription[] {
	const all = useCaseTaskDescriptions();
	return useMemo(
		() =>
			all
				.filter((d) => !d.ynDeleted && d.ynActive)
				.sort((a, b) =>
					a.CaseTaskDescription.localeCompare(b.CaseTaskDescription),
				),
		[all],
	);
}

export function useDescriptionOptions(): SelectOption[] {
	const rows = useActiveDescriptions();
	return useMemo(
		() => rows.map((d) => ({ id: d.id, label: d.CaseTaskDescription })),
		[rows],
	);
}

/** Tickets that are not deleted: label POT, hint File # and client. */
export function useTicketOptions(): SelectOption[] {
	const tickets = useTickets();
	const cases = useCases();
	const clients = useClients();
	return useMemo(() => {
		const caseById = new Map(cases.map((c) => [c.id, c]));
		const clientById = new Map(clients.map((c) => [c.id, c]));
		return tickets
			.filter((t) => !t.ynDeleted)
			.sort((a, b) => a.POT.localeCompare(b.POT))
			.map((t) => {
				const file = caseById.get(t.fkTicketFileNumberID)?.FileNumber;
				const client = personName(clientById.get(t.fkClientID));
				return {
					id: t.id,
					label: t.POT,
					hint: [file ? `File ${file}` : "", client].filter(Boolean).join(", "),
				};
			});
	}, [tickets, cases, clients]);
}
