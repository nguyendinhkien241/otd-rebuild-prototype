export const InvoiceStatusValues = ["Issued", "Void"] as const;
export type InvoiceStatus = (typeof InvoiceStatusValues)[number];
export const InvoiceStatusLabels: Record<InvoiceStatus, string> = {
	Issued: "Issued",
	Void: "Void",
};

export interface Invoice {
	id: string;
	InvoiceNumber: number;
	fkTicketID: string;
	InvoiceDate: string;
	fkOfficeID: string;
	fkUserID: string;
	Status: InvoiceStatus;
	VoidReason?: string;
	VoidDate?: string;
	fkVoidUserID?: string;
	fkSnapshotID: string;
}

export type InvoiceInput = Omit<Invoice, "id">;
