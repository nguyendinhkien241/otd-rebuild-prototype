import type { AgentStatus } from "./model/types";

export const mockAgentStatuses: AgentStatus[] = [
	{
		id: "ast-0001",
		Description: "Active",
		ynIsAgentActive: true,
		ynIsActive: true,
		ynDeleted: false,
	},
	{
		id: "ast-0002",
		Description: "Retired",
		ynIsAgentActive: false,
		ynIsActive: true,
		ynDeleted: false,
	},
	{
		id: "ast-0003",
		Description: "On Leave",
		ynIsAgentActive: false,
		ynIsActive: true,
		ynDeleted: false,
	},
	{
		id: "ast-0004",
		Description: "Probationary",
		ynIsAgentActive: true,
		ynIsActive: false,
		ynDeleted: false,
	},
	{
		id: "ast-0005",
		Description: "Test Status",
		ynIsAgentActive: true,
		ynIsActive: false,
		ynDeleted: true,
	},
];
