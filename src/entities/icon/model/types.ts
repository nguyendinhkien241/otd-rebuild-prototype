export interface Icon {
	id: string;
	ICON: string;
	ynIsActive: boolean;
	ynDeleted: boolean;
}

export type IconInput = Omit<Icon, "id">;
