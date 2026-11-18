import type { Gender } from "./model/types";

export const mockGenders: Gender[] = [
	{
		id: "gnd-0001",
		Gender: "Male",
		SystemCode: "male",
		ynIsActive: true,
		ynDeleted: false,
	},
	{
		id: "gnd-0002",
		Gender: "Female",
		SystemCode: "female",
		ynIsActive: true,
		ynDeleted: false,
	},
	{
		// Not coded: letters greet without a title (ProgramSettings.ynPaoloLetterStyle).
		id: "gnd-0003",
		Gender: "Non-binary",
		ynIsActive: true,
		ynDeleted: false,
	},
	{
		id: "gnd-0004",
		Gender: "Prefer not to say",
		ynIsActive: false,
		ynDeleted: false,
	},
	{
		id: "gnd-0005",
		Gender: "Test Gender",
		ynIsActive: false,
		ynDeleted: true,
	},
];
