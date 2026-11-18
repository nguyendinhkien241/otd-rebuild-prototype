/** "Lastname, FirstName" (a business has only a last name). */
export function clientName(
	c: { Lastname: string; FirstName?: string } | undefined,
): string {
	if (!c) return "";
	return c.FirstName ? `${c.Lastname}, ${c.FirstName}` : c.Lastname;
}
