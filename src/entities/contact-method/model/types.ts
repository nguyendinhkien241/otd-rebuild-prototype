export interface ContactMethod {
	id: string;
	Description: string;
	SystemCode?: ContactMethodSystemCode;
	ynIsActive: boolean;
	ynDeleted: boolean;
}

export type ContactMethodInput = Omit<ContactMethod, "id">;

export const ContactMethodSystemCodeValues = ["discrete"] as const;
export type ContactMethodSystemCode =
	(typeof ContactMethodSystemCodeValues)[number];
export const ContactMethodSystemCodeLabels: Record<
	ContactMethodSystemCode,
	string
> = {
	discrete: "DISCRETE",
};
