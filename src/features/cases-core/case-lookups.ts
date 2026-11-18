"use client";

import { useMemo } from "react";
import { useAgents } from "@/entities/agent";
import { useAgentCompanies } from "@/entities/agent-company";
import { type Client, useClients } from "@/entities/client";
import { type Court, useCourts } from "@/entities/court";
import { useIcons } from "@/entities/icon";
import { useInterpreteurs } from "@/entities/interpreteur";
import { useOffices } from "@/entities/office";
import { type Officer, useOfficers } from "@/entities/officer";
import { useTicketTypes } from "@/entities/ticket-type";
import { useUsers } from "@/entities/user";
import type { SelectOption } from "@/shared/ui";

/** "Priya Raman"; a business client has only a last name. */
export function clientName(
	c: Pick<Client, "FirstName" | "Lastname"> | undefined,
) {
	if (!c) return "";
	return [c.FirstName, c.Lastname].filter(Boolean).join(" ");
}

export function officerLabel(o: Officer): string {
	const name = [o.FirstName, o.LastName].filter(Boolean).join(" ");
	return `${name}, badge ${o.BadgeNumber}`;
}

/** Options of a catalog: rows active and not deleted, plus the row already chosen even when it was switched
 *  off (CBR-21). */
function options<
	T extends { id: string; ynIsActive?: boolean; ynDeleted?: boolean },
>(
	rows: T[],
	label: (r: T) => string,
	selected?: string | null,
): SelectOption[] {
	return rows
		.filter(
			(r) =>
				(r.ynIsActive !== false && !r.ynDeleted) ||
				(selected !== undefined && selected !== null && r.id === selected),
		)
		.map((r) => ({ id: r.id, label: label(r) }));
}

/** Names and option lists of the lookups the Case forms and lists use. */
export function useCaseLookups(
	selected: {
		client?: string | null;
		icon?: string | null;
		court?: string | null;
		officer?: string | null;
		interviewer?: string | null;
		office?: string | null;
		appearanceType?: string | null;
		agent?: string | null;
		interpreter?: string | null;
		incomingFirm?: string | null;
	} = {},
) {
	const clients = useClients();
	const courts = useCourts();
	const icons = useIcons();
	const officers = useOfficers();
	const users = useUsers();
	const offices = useOffices();
	const types = useTicketTypes();
	const agents = useAgents();
	const interpreters = useInterpreteurs();
	const companies = useAgentCompanies();

	return useMemo(() => {
		const name = (list: { id: string }[], pick: (r: never) => string) => {
			const map = new Map(list.map((r) => [r.id, pick(r as never)]));
			return (id: string | null | undefined) => (id ? (map.get(id) ?? "") : "");
		};
		return {
			clientOptions: options(
				clients.filter((c) => !c.ynDeleted || c.id === selected.client),
				clientName,
				selected.client,
			),
			iconOptions: options(icons, (r) => r.ICON, selected.icon),
			courtOptions: options(courts, (r: Court) => r.CourtName, selected.court),
			officerOptions: officers
				.filter(
					(o) => (!o.ynRetired && !o.ynDeleted) || o.id === selected.officer,
				)
				.map((o) => ({ id: o.id, label: officerLabel(o) })),
			userOptions: options(
				users.map((u) => ({ ...u, ynDeleted: false })),
				(u) => u.FullName,
				selected.interviewer,
			),
			officeOptions: options(offices, (r) => r.OfficeName, selected.office),
			appearanceTypeOptions: options(
				types,
				(r) => r.Description,
				selected.appearanceType,
			),
			agentOptions: options(
				agents.map((a) => ({ ...a, ynIsActive: true })),
				(a) => a.Name,
				selected.agent,
			),
			interpreterOptions: options(
				interpreters,
				(r) => r.Language,
				selected.interpreter,
			),
			firmOptions: options(
				companies,
				(r) => r.CompanyName,
				selected.incomingFirm,
			),
			courtIcon: (courtId: string | null | undefined) =>
				courts.find((c) => c.id === courtId)?.fkIconID,
			courtDefaultFilingForm: (courtId: string | null | undefined) =>
				courts.find((c) => c.id === courtId)?.DefaultFilingForm,
			courtsOfIcon: (iconId: string | null | undefined): SelectOption[] =>
				options(
					courts.filter((c) => !iconId || c.fkIconID === iconId),
					(r) => r.CourtName,
					selected.court,
				),
			clientById: (id: string | null | undefined) =>
				clients.find((c) => c.id === id),
			courtName: name(courts, (r: Court) => r.CourtName),
			userName: name(users, (r: { FullName: string }) => r.FullName),
			officeName: name(offices, (r: { OfficeName: string }) => r.OfficeName),
			typeName: name(types, (r: { Description: string }) => r.Description),
			officerName: (id: string | null | undefined) => {
				const o = officers.find((x) => x.id === id);
				return o ? officerLabel(o) : "";
			},
			firmName: name(companies, (r: { CompanyName: string }) => r.CompanyName),
		};
	}, [
		clients,
		courts,
		icons,
		officers,
		users,
		offices,
		types,
		agents,
		interpreters,
		companies,
		selected.client,
		selected.icon,
		selected.court,
		selected.officer,
		selected.interviewer,
		selected.office,
		selected.appearanceType,
		selected.agent,
		selected.interpreter,
		selected.incomingFirm,
	]);
}
