/** Join row (no business key in the spec; `id` is added for the mock store). */
export interface AgentCourt {
	id: string;
	fkCompanyID: string;
	fkCourtID: string;
	ynDeleted: boolean;
}

export type AgentCourtInput = Omit<AgentCourt, "id">;
