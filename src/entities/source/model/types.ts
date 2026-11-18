export interface Source {
	id: string;
	Source: string;
	SystemCode?: SourceSystemCode;
	ynIsActive: boolean;
	ynDeleted: boolean;
}

export type SourceInput = Omit<Source, "id">;

export const SourceSystemCodeValues = ["repeat"] as const;
export type SourceSystemCode = (typeof SourceSystemCodeValues)[number];
export const SourceSystemCodeLabels: Record<SourceSystemCode, string> = {
	repeat: "Repeat",
};
