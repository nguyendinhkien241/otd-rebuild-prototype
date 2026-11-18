export interface AgentCompany {
	id: string;
	CompanyName: string;
	Address?: string;
	Address2?: string;
	City?: string;
	Province?: string;
	Postal?: string;
	Email?: string;
	Fax?: string;
	fkPrimaryContact?: string;
	ynIsActive: boolean;
	ynDeleted: boolean;
}

export type AgentCompanyInput = Omit<AgentCompany, "id">;
