import type { ComponentType } from "react";

/** One group of the global search (DESIGN.md §5 App shell; `specs/overview.md` §Ô tìm toàn cục).
 *  `Group` renders its results for `query` with <SearchResultList items onNavigate data-testid="search-<id>">,
 *  filtering its own data (soft-deleted rows excluded, CBR-21). The shell renders each group in
 *  `<section data-testid="shell-search-group-<id>">` and hides a group that has no result. */
export interface SearchGroup {
	id: string;
	/** "Clients", "Cases", "Tickets". */
	label: string;
	Group: ComponentType<{ query: string; onNavigate: () => void }>;
}

/** Filled by the modules that own the groups (clients: "Clients"; cases: "Cases", "Tickets"). */
export const SEARCH_GROUPS: SearchGroup[] = [];
