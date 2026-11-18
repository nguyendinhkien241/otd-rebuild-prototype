"use client";

import { useClients } from "@/entities/client";
import { clientFullName, clientName } from "@/features/clients-core";
import { SearchResultList } from "@/shared/ui";

const norm = (v: string | undefined) => (v ?? "").trim().toLowerCase();

/** Group "Clients" of the global search (REQ-CLI-03): last name or first name starts with the text; deleted clients are left out (CBR-21). */
export function ClientsSearchGroup({
	query,
	onNavigate,
}: {
	query: string;
	onNavigate: () => void;
}) {
	const clients = useClients();
	const q = norm(query);
	const items = clients
		.filter(
			(c) =>
				!c.ynDeleted &&
				q !== "" &&
				(norm(c.Lastname).startsWith(q) ||
					norm(c.FirstName).startsWith(q) ||
					norm(clientFullName(c)).startsWith(q) ||
					norm(`${c.Lastname} ${c.FirstName ?? ""}`).startsWith(q)),
		)
		.sort(
			(a, b) =>
				a.Lastname.localeCompare(b.Lastname) ||
				(a.FirstName ?? "").localeCompare(b.FirstName ?? ""),
		)
		.slice(0, 8)
		.map((c) => ({
			id: c.id,
			title: clientName(c),
			meta: c.homephone || c.Cell || undefined,
			href: `/clients/${c.id}`,
		}));
	return (
		<SearchResultList
			data-testid="search-clients"
			items={items}
			onNavigate={onNavigate}
		/>
	);
}
