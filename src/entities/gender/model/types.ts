export interface Gender {
	id: string;
	Gender: string;
	SystemCode?: GenderSystemCode;
	ynIsActive: boolean;
	ynDeleted: boolean;
}

export type GenderInput = Omit<Gender, "id">;

export const GenderSystemCodeValues = ["male", "female"] as const;
export type GenderSystemCode = (typeof GenderSystemCodeValues)[number];
export const GenderSystemCodeLabels: Record<GenderSystemCode, string> = {
	male: "Male",
	female: "Female",
};
