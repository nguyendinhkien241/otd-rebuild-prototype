export interface ClientInstruction {
	id: string;
	Instruction: string;
	ynIsActive: boolean;
	ynDeleted: boolean;
}

export type ClientInstructionInput = Omit<ClientInstruction, "id">;
