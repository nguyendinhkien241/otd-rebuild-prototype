"use client";

import { SEARCH_GROUPS } from "@/app/search";
import { SearchBox } from "@/shared/ui";

/** Global search of the header: one combobox, one result group per SEARCH_GROUPS entry (Clients, Cases, Tickets). */
export function GlobalSearch() {
	return (
		<SearchBox
			className="w-full max-w-md"
			data-testid="shell-search"
			groups={SEARCH_GROUPS.map(({ id, label, Group }) => ({
				id,
				label,
				render: (query, onNavigate) => (
					<Group onNavigate={onNavigate} query={query} />
				),
			}))}
			hint="Search by client name, File # or POT."
			label="Search clients, cases and tickets"
			placeholder="Search clients, cases and tickets"
		/>
	);
}
