"use client";

import { Plus } from "lucide-react";
import { usePathname, useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { useCases } from "@/entities/case";
import { type Client, useClients } from "@/entities/client";
import { useTickets } from "@/entities/ticket";
import {
	casesCreateHref,
	clientHref,
	deleteBlockedReason,
	useDeleteClient,
} from "@/features/clients-core";
import { msg } from "@/shared/lib/messages";
import { useSession } from "@/shared/lib/session";
import {
	Button,
	type Column,
	DataTable,
	DateCell,
	EmptyState,
	Link,
	Mono,
	PageBody,
	PageHeader,
	type PageHeaderMoreItem,
	Select,
	type SortDescriptor,
} from "@/shared/ui";

type Mode = "name" | "file" | "pot" | "keyword";

const MODES = [
	{ id: "name", label: "Name" },
	{ id: "file", label: "File #" },
	{ id: "pot", label: "POT" },
	{ id: "keyword", label: "Keyword" },
];

interface Line {
	key: string;
	client: Client;
	pot?: string;
}

const norm = (v: string | undefined) => (v ?? "").trim().toLowerCase();

const byName = (a: Client, b: Client) =>
	a.Lastname.localeCompare(b.Lastname) ||
	(a.FirstName ?? "").localeCompare(b.FirstName ?? "");

const KEYWORD_FIELDS = [
	"FirstName",
	"Lastname",
	"Address",
	"Postal",
	"homephone",
	"businessphone",
	"Cell",
	"Fax",
	"Notes",
	"Email",
] as const;

/** SCR-CLI-07: find a client by name, File #, POT or keyword, then open the file. */
export default function ClientsList() {
	const router = useRouter();
	const pathname = usePathname() ?? "/clients";
	const session = useSession();
	const clients = useClients();
	const cases = useCases();
	const tickets = useTickets();
	const [mode, setMode] = useState<Mode>("name");
	const [query, setQuery] = useState("");
	const [sort, setSort] = useState<SortDescriptor>({
		column: "last-name",
		direction: "ascending",
	});
	const del = useDeleteClient();

	const q = norm(query);
	const active = useMemo(() => clients.filter((c) => !c.ynDeleted), [clients]);

	const lines = useMemo<Line[]>(() => {
		const byId = new Map(active.map((c) => [c.id, c] as const));
		if (q === "")
			return [...active].sort(byName).map((c) => ({ key: c.id, client: c }));
		const out: Line[] = [];
		if (mode === "name") {
			for (const c of active) {
				if (norm(c.Lastname).startsWith(q) || norm(c.FirstName).startsWith(q))
					out.push({ key: c.id, client: c });
			}
			out.sort((a, b) => byName(a.client, b.client));
		} else if (mode === "file") {
			const n = Number(q);
			const seen = new Set<string>();
			if (Number.isInteger(n)) {
				for (const k of cases) {
					if (k.ynDeleted || k.FileNumber !== n || seen.has(k.fkClientID))
						continue;
					const c = byId.get(k.fkClientID);
					if (!c) continue;
					seen.add(c.id);
					out.push({ key: c.id, client: c });
				}
			}
			out.sort((a, b) => byName(a.client, b.client));
		} else if (mode === "pot") {
			for (const t of tickets) {
				if (t.ynDeleted || !norm(t.POT).includes(q)) continue;
				const c = byId.get(t.fkClientID);
				if (c) out.push({ key: `${c.id}:${t.id}`, client: c, pot: t.POT });
			}
			out.sort((a, b) => byName(a.client, b.client));
		} else {
			for (const c of active) {
				const hitField = KEYWORD_FIELDS.some((f) => norm(c[f]).includes(q));
				const pots = tickets
					.filter(
						(t) =>
							!t.ynDeleted && t.fkClientID === c.id && norm(t.POT).includes(q),
					)
					.map((t) => t.POT);
				if (hitField || pots.length > 0)
					out.push({ key: c.id, client: c, pot: pots.join(", ") });
			}
			out.sort((a, b) => byName(a.client, b.client));
		}
		return out;
	}, [active, cases, tickets, mode, q]);

	const rows = useMemo(() => {
		if (sort.column !== "last-name") return lines;
		const dir = sort.direction === "ascending" ? 1 : -1;
		return [...lines].sort((a, b) => dir * byName(a.client, b.client));
	}, [lines, sort]);

	const showPot = q !== "" && (mode === "pot" || mode === "keyword");

	const newClient = () =>
		router.push(
			`/clients/new${mode === "name" && query.trim() ? `?lastname=${encodeURIComponent(query.trim())}` : ""}`,
		);

	const columns: Column<Line>[] = [
		{
			id: "last-name",
			name: "Last Name",
			width: 220,
			isRowHeader: true,
			allowsSorting: true,
			render: (r) => (
				<Link data-testid="clients-link-name" href={clientHref(r.client.id)}>
					{r.client.Lastname}
				</Link>
			),
		},
		{
			id: "first-name",
			name: "First Name",
			width: 180,
			render: (r) => r.client.FirstName ?? "",
		},
		{ id: "address", name: "Address", render: (r) => r.client.Address ?? "" },
		{
			id: "home-phone",
			name: "Home Phone",
			width: 160,
			render: (r) => r.client.homephone ?? "",
		},
		{
			id: "intake-date",
			name: "Intake Date",
			width: 140,
			render: (r) => <DateCell value={r.client.IntakeDate} />,
		},
		...(showPot
			? [
					{
						id: "matching-pot",
						name: "Matching POT",
						width: 160,
						render: (r: Line) => <Mono>{r.pot ?? ""}</Mono>,
					},
				]
			: []),
	];

	const newButton = (variant: "primary" | "secondary", testId: string) => (
		<Button data-testid={testId} onPress={newClient} variant={variant}>
			{variant === "primary" ? (
				<Plus aria-hidden="true" className="-ml-1 size-4" strokeWidth={2} />
			) : null}
			New Client
		</Button>
	);

	const empty =
		active.length === 0 ? (
			<EmptyState
				action={newButton("secondary", "clients-empty-btn-new")}
				data-testid="clients-empty"
				title="No clients yet."
			/>
		) : mode === "name" ? (
			<EmptyState
				action={newButton("secondary", "clients-empty-btn-new")}
				data-testid="clients-empty"
				title={msg("MSG_CLI_C01")}
			/>
		) : (
			<EmptyState data-testid="clients-empty" title={msg("MSG_CLI_I02")} />
		);

	const more: PageHeaderMoreItem[] = [
		{
			id: "reports",
			label: "Reports",
			"data-testid": "clients-btn-reports",
			onAction: () => router.push("/clients/reports"),
		},
		...(session?.role === "ROLE-ADMIN"
			? [
					{
						id: "deleted",
						label: "Deleted clients and tickets",
						"data-testid": "clients-btn-deleted",
						onAction: () => router.push("/clients/deleted"),
					},
				]
			: []),
	];

	return (
		<PageBody data-testid="page-clients-list" fill>
			<PageHeader
				more={more}
				moreTestId="clients-header-btn-more"
				primary={newButton("primary", "clients-btn-new")}
				title="Clients"
			/>
			<DataTable
				aria-label="Clients"
				columns={columns}
				data-testid="tbl-clients"
				dependencies={[sort, mode, showPot]}
				empty={empty}
				fillHeight
				getRowId={(r) => r.key}
				onRowAction={(r) => router.push(clientHref(r.client.id))}
				onSortChange={setSort}
				rowActions={[
					{
						id: "open",
						label: "Open",
						onAction: (r) => router.push(clientHref(r.client.id)),
					},
					{
						id: "add-case",
						label: "Add New Case",
						onAction: (r) =>
							router.push(casesCreateHref(r.client.id, pathname)),
					},
					{
						id: "delete",
						label: "Delete Client",
						danger: true,
						isDisabled: (r) => deleteBlockedReason(r.client) !== undefined,
						disabledReason: (r) => deleteBlockedReason(r.client) ?? "",
						onAction: (r) => del.request(r.client),
					},
				]}
				rowDataAttrs={(r) => ({
					"data-row": "client",
					"data-client-id": r.client.id,
				})}
				rows={rows}
				search={{
					value: query,
					onChange: setQuery,
					searchLabel: "Search",
					searchPlaceholder: "Name, File #, POT or keyword",
				}}
				sortDescriptor={sort}
				toolbarStart={
					<div className="mb-2 w-72">
						<Select
							className="flex-row! items-center gap-3 [&>button]:flex-1 [&>label]:shrink-0 [&>label]:whitespace-nowrap"
							data-testid="select-clients-search-by"
							label="Search by"
							onSelectionChange={(k) => setMode(String(k) as Mode)}
							options={MODES}
							selectedKey={mode}
						/>
					</div>
				}
			/>
			{del.dialog}
		</PageBody>
	);
}
