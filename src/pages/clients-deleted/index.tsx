"use client";

import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { logAudit } from "@/entities/audit-entry";
import { type Client, useClients } from "@/entities/client";
import { useOffenseWordings } from "@/entities/offense-wording";
import { type Ticket, updateTicket, useTickets } from "@/entities/ticket";
import { clientHref, restoreClient } from "@/features/clients-core";
import { msg } from "@/shared/lib/messages";
import { useSession } from "@/shared/lib/session";
import {
	type Column,
	DataTable,
	EmptyState,
	Mono,
	NoAccess,
	PageBody,
	PageHeader,
	StatusTabs,
	toast,
} from "@/shared/ui";

type Kind = "clients" | "tickets";

interface Line {
	key: string;
	kind: Kind;
	client: Client;
	ticket?: Ticket;
}

const byName = (a: Client, b: Client) =>
	a.Lastname.localeCompare(b.Lastname) ||
	(a.FirstName ?? "").localeCompare(b.FirstName ?? "");

/** SCR-CLI-03: deleted clients and deleted tickets, and the way to restore them. ROLE-ADMIN only. */
export default function ClientsDeleted() {
	const router = useRouter();
	const session = useSession();
	const clients = useClients();
	const tickets = useTickets();
	const wordings = useOffenseWordings();
	const [kind, setKind] = useState<Kind>("clients");
	const [query, setQuery] = useState("");

	const clientRows = useMemo<Line[]>(
		() =>
			clients
				.filter((c) => c.ynDeleted)
				.sort(byName)
				.map((c) => ({ key: c.id, kind: "clients", client: c })),
		[clients],
	);
	const ticketRows = useMemo<Line[]>(() => {
		const out: Line[] = [];
		for (const t of tickets) {
			if (!t.ynDeleted) continue;
			const c = clients.find((x) => x.id === t.fkClientID);
			if (c) out.push({ key: t.id, kind: "tickets", client: c, ticket: t });
		}
		return out.sort((a, b) => byName(a.client, b.client));
	}, [tickets, clients]);

	if (session?.role !== "ROLE-ADMIN") {
		return (
			<PageBody data-testid="page-clients-deleted">
				<PageHeader title="Deleted Clients and Tickets" />
				<NoAccess backHref="/clients" backLabel="Back to Clients" />
			</PageBody>
		);
	}

	const q = query.trim().toLowerCase();
	const rows = (kind === "clients" ? clientRows : ticketRows).filter((r) => {
		if (!q) return true;
		const name =
			`${r.client.FirstName ?? ""} ${r.client.Lastname}`.toLowerCase();
		return (
			name.includes(q) || (r.ticket?.POT.toLowerCase().includes(q) ?? false)
		);
	});

	/** Why "Restore Ticket" is dimmed: the client is deleted, or another active ticket has the same POT. */
	const ticketBlock = (r: Line): string | undefined => {
		if (!r.ticket) return undefined;
		if (r.client.ynDeleted) return msg("MSG_CASE_E09");
		const t = r.ticket;
		if (tickets.some((x) => x.id !== t.id && !x.ynDeleted && x.POT === t.POT))
			return msg("MSG_GLOBAL_E04");
		return undefined;
	};

	const columns: Column<Line>[] = [
		{
			id: "last-name",
			name: "Last Name",
			width: 220,
			isRowHeader: true,
			render: (r) => r.client.Lastname,
		},
		{
			id: "first-name",
			name: "First Name",
			width: 180,
			render: (r) => r.client.FirstName ?? "",
		},
		...(kind === "tickets"
			? [
					{
						id: "pot",
						name: "POT",
						width: 160,
						render: (r: Line) => <Mono>{r.ticket?.POT ?? ""}</Mono>,
					},
					{
						id: "offence-wording",
						name: "Offence Wording",
						wrap: true,
						render: (r: Line) =>
							wordings.find((w) => w.id === r.ticket?.fkOffenseWordingID)
								?.Description ?? "",
					},
				]
			: []),
	];

	return (
		<PageBody data-testid="page-clients-deleted" fill>
			<PageHeader
				breadcrumbs={[
					{ label: "Clients", href: "/clients" },
					{ label: "Deleted" },
				]}
				title="Deleted Clients and Tickets"
			/>
			<DataTable
				aria-label="Deleted records"
				columns={columns}
				data-testid="tbl-clients-deleted"
				dependencies={[kind, tickets, clients]}
				empty={<EmptyState title="Nothing has been deleted." />}
				fillHeight
				getRowId={(r) => r.key}
				rowActions={[
					{
						id: "view",
						label: "View Client (Read-only)",
						onAction: (r) => router.push(clientHref(r.client.id)),
					},
					{
						id: "restore-client",
						label: "Restore Client",
						isHidden: (r) => r.kind !== "clients",
						onAction: (r) => {
							restoreClient(r.client, session?.id ?? "");
							toast.success("Client restored");
						},
					},
					{
						id: "restore-ticket",
						label: "Restore Ticket",
						isHidden: (r) => r.kind !== "tickets",
						isDisabled: (r) => ticketBlock(r) !== undefined,
						disabledReason: (r) => ticketBlock(r) ?? "",
						onAction: (r) => {
							if (!r.ticket || ticketBlock(r)) return;
							updateTicket(r.ticket.id, { ynDeleted: false });
							logAudit({
								entity: "Ticket",
								recordId: r.ticket.id,
								action: "Restored",
								userId: session?.id ?? "",
							});
							toast.success("Ticket restored");
						},
					},
				]}
				rowDataAttrs={(r): Record<string, string> =>
					r.kind === "clients"
						? { "data-row": "deleted-client", "data-client-id": r.client.id }
						: {
								"data-row": "deleted-ticket",
								"data-ticket-id": r.ticket?.id ?? "",
							}
				}
				rows={rows}
				search={{
					value: query,
					onChange: setQuery,
					searchLabel: "Search",
					searchPlaceholder: "Name or POT",
				}}
				toolbarStart={
					<StatusTabs
						aria-label="Records"
						data-testid="clients-deleted-tabs"
						items={[
							{ id: "clients", label: "Clients", count: clientRows.length },
							{ id: "tickets", label: "Tickets", count: ticketRows.length },
						]}
						onSelectionChange={(id) => setKind(id as Kind)}
						selectedKey={kind}
					/>
				}
			/>
		</PageBody>
	);
}
