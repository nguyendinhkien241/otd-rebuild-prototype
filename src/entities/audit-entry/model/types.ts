export interface AuditEntry {
	id: string;
	fkUserID: string;
	DateTimeStamp: string;
	EntityName: string;
	RecordID: string;
	Action: string;
	FieldName?: string;
	OldValue?: string;
	NewValue?: string;
	Reason?: string;
}

export type AuditEntryInput = Omit<AuditEntry, "id">;
