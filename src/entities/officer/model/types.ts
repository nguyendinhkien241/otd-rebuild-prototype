export interface Officer {
	id: string;
	FirstName?: string;
	LastName: string;
	BadgeNumber: string;
	DivisionNumber?: string;
	iconnumber?: string;
	comments?: string;
	ynRetired: boolean;
	ynDeleted: boolean;
}

export type OfficerInput = Omit<Officer, "id">;
