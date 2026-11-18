interface NamedClient {
	FirstName?: string;
	Lastname: string;
}

/** "Lastname, FirstName"; only the last name when there is no first name (a business). */
export function clientName(c: NamedClient): string {
	const first = c.FirstName?.trim();
	return first ? `${c.Lastname}, ${first}` : c.Lastname;
}

/** "FirstName Lastname", used in page titles. */
export function clientFullName(c: NamedClient): string {
	const first = c.FirstName?.trim();
	return first ? `${first} ${c.Lastname}` : c.Lastname;
}
