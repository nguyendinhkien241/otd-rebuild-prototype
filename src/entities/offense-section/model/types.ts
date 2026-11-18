export interface OffenseSection {
	id: string;
	SectionNumber: string;
	ShortForm?: string;
	Points?: number;
	CVORPoints?: number;
	fkOffenceSectionActID?: string;
	FieldGroupCode?: OffenseSectionFieldGroupCode;
	ynIsActive: boolean;
	ynDeleted: boolean;
}

export type OffenseSectionInput = Omit<OffenseSection, "id">;

export const OffenseSectionFieldGroupCodeValues = [
	"speeding",
	"weight",
] as const;
export type OffenseSectionFieldGroupCode =
	(typeof OffenseSectionFieldGroupCodeValues)[number];
export const OffenseSectionFieldGroupCodeLabels: Record<
	OffenseSectionFieldGroupCode,
	string
> = {
	speeding: "Speeding",
	weight: "Weight",
};
