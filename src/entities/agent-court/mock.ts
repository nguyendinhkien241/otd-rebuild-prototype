import type { AgentCourt } from "./model/types";

const row = (
	n: number,
	fkCompanyID: string,
	fkCourtID: string,
	ynDeleted = false,
): AgentCourt => ({
	id: `acr-${String(n).padStart(4, "0")}`,
	fkCompanyID,
	fkCourtID,
	ynDeleted,
});

export const mockAgentCourts: AgentCourt[] = [
	row(1, "agc-0001", "crt-0001"),
	row(2, "agc-0001", "crt-0002"),
	row(3, "agc-0001", "crt-0003"),
	row(4, "agc-0002", "crt-0004"),
	row(5, "agc-0002", "crt-0007"),
	row(6, "agc-0003", "crt-0005"),
	row(7, "agc-0003", "crt-0003"),
	row(8, "agc-0004", "crt-0008"),
	row(9, "agc-0005", "crt-0001"),
	row(10, "agc-0005", "crt-0002"),
	row(11, "agc-0005", "crt-0003"),
	row(12, "agc-0005", "crt-0004"),
	row(13, "agc-0006", "crt-0006"),
	// Link removed (soft-deleted); the same pair can be added again.
	row(14, "agc-0001", "crt-0004", true),
];
