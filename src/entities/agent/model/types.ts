export interface Agent {
	id: string;
	Name: string;
	Company?: string;
	fkCompanyID?: string;
	FullHomeAddress?: string;
	Cel?: string;
	fkAgentStatusID?: string;
	ynDeleted: boolean;
}

export type AgentInput = Omit<Agent, "id">;
