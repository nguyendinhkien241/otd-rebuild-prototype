interface NamedClient {
	FirstName?: string;
	Lastname: string;
}

/** Table cells: "Lastname, FirstName"; a business (no first name) keeps its name. */
export function clientTableName(c: NamedClient | undefined): string {
	if (!c) return "";
	const first = c.FirstName?.trim();
	return first ? `${c.Lastname}, ${first}` : c.Lastname;
}

/** Page and dialog titles, breadcrumbs, info blocks: "FirstName Lastname"; a business keeps its name. */
export function clientTitleName(c: NamedClient | undefined): string {
	if (!c) return "";
	const first = c.FirstName?.trim();
	return first ? `${first} ${c.Lastname}` : c.Lastname;
}
