import type { ClientInstruction } from "./model/types";

const row = (
	n: number,
	Instruction: string,
	ynIsActive = true,
	ynDeleted = false,
): ClientInstruction => ({
	id: `cin-${String(n).padStart(4, "0")}`,
	Instruction,
	ynIsActive,
	ynDeleted,
});

export const mockClientInstructions: ClientInstruction[] = [
	row(1, "Do not leave voicemail"),
	row(2, "Email only"),
	row(3, "Call before 5 pm"),
	row(4, "Send letters to alternate address"),
	row(5, "Client is hard of hearing - speak slowly"),
	row(6, "Interpreter required for all calls"),
	row(7, "Do not contact at work", false),
	row(8, "Test Instruction", false, true),
];
