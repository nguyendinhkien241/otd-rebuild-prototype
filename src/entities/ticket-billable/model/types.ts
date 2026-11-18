export interface TicketBillable {
	id: string;
	fkTicketID: string;
	fkClientID: string;
	fkBillableItemID: string;
	fkCaseTaskID?: string;
	fkInvoiceID?: string;
	Rate: number;
	fkRateTypeID: string;
	Qty: number;
	fkTaxRateID: string;
	Tax: number;
	SubTotal: number;
	DiscountAmount?: number;
	TaxReal?: number;
	Total?: number;
	TotalPaid: number;
	WriteOffAmount: number;
	DateCompleted: string;
	fkEmployeeID?: string;
	Comments?: string;
	DateEntered: string;
	TimeEntered: string;
	ynDeleted: boolean;
	ynDeletedWithTicket: boolean;
}

export type TicketBillableInput = Omit<TicketBillable, "id">;
