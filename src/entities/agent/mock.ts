import type { Agent } from "./model/types";

// fkAgentStatusID: ast-0001 Active, ast-0002 Retired, ast-0003 On Leave; empty = active.
export const mockAgents: Agent[] = [
	{
		id: "agt-0001",
		Name: "Victor Almeida",
		fkCompanyID: "agc-0001",
		Cel: "416-555-2001",
		fkAgentStatusID: "ast-0001",
		ynDeleted: false,
	},
	{
		id: "agt-0002",
		Name: "Hannah Brooks",
		fkCompanyID: "agc-0001",
		Cel: "416-555-2002",
		ynDeleted: false,
	},
	{
		id: "agt-0003",
		Name: "Samir Khoury",
		fkCompanyID: "agc-0002",
		FullHomeAddress: "12 Lakeview Crescent\nMississauga, ON L5G 2K4",
		Cel: "905-555-2003",
		fkAgentStatusID: "ast-0001",
		ynDeleted: false,
	},
	{
		id: "agt-0004",
		Name: "Julia Fontaine",
		fkCompanyID: "agc-0002",
		Cel: "905-555-2004",
		fkAgentStatusID: "ast-0003",
		ynDeleted: false,
	},
	{
		id: "agt-0005",
		Name: "Peter Zhao",
		fkCompanyID: "agc-0003",
		Cel: "905-555-2005",
		fkAgentStatusID: "ast-0001",
		ynDeleted: false,
	},
	{
		id: "agt-0006",
		Name: "Danielle Roy",
		fkCompanyID: "agc-0003",
		Cel: "905-555-2006",
		ynDeleted: false,
	},
	{
		id: "agt-0007",
		Name: "Omar Haddad",
		fkCompanyID: "agc-0004",
		Cel: "905-555-2007",
		fkAgentStatusID: "ast-0001",
		ynDeleted: false,
	},
	{
		// Retired: Agent counts as deactivated through its status.
		id: "agt-0008",
		Name: "Gerald Whitfield",
		fkCompanyID: "agc-0004",
		fkAgentStatusID: "ast-0002",
		ynDeleted: false,
	},
	{
		id: "agt-0009",
		Name: "Paolo Ricci",
		fkCompanyID: "agc-0005",
		Cel: "416-555-2009",
		fkAgentStatusID: "ast-0001",
		ynDeleted: false,
	},
	{
		// Free-text company: an agent that belongs to no AgentCompany.
		id: "agt-0010",
		Name: "Christine Beaulieu",
		Company: "Beaulieu Independent Paralegal",
		Cel: "613-555-2010",
		ynDeleted: false,
	},
	{
		// Belongs to an inactive company: not selectable for new work (BR-FIRM-32).
		id: "agt-0011",
		Name: "Keith Donnelly",
		fkCompanyID: "agc-0006",
		ynDeleted: false,
	},
	{
		id: "agt-0012",
		Name: "Test Agent",
		ynDeleted: true,
	},
];
