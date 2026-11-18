export interface DisclosurePdf {
	id: string;
	fkDisclosureID: string;
	fkSnapshotID: string;
	DateGenerated: string;
	fkGeneratedByUserID: string;
	fkCourtID: string;
	PrintedFaxArea: string;
	PrintedFaxNum: string;
}

export type DisclosurePdfInput = Omit<DisclosurePdf, "id">;
