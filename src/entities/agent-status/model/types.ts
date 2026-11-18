export interface AgentStatus {
	id: string;
	Description: string;
	ynIsAgentActive: boolean;
	ynIsActive: boolean;
	ynDeleted: boolean;
}

export type AgentStatusInput = Omit<AgentStatus, "id">;
