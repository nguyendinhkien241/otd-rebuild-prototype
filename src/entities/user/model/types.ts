export interface User {
	id: string;
	Email: string;
	FullName: string;
	Initials?: string;
	SignatureLine?: string;
	Role: UserRole;
	fkOfficeID: string;
	ynIsActive: boolean;
	ynMustChangePassword: boolean;
}

export type UserInput = Omit<User, "id">;

export const UserRoleValues = ["ROLE-ADMIN", "ROLE-STAFF"] as const;
export type UserRole = (typeof UserRoleValues)[number];
export const UserRoleLabels: Record<UserRole, string> = {
	"ROLE-ADMIN": "Admin",
	"ROLE-STAFF": "Staff",
};
