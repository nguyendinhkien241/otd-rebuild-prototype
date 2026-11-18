export interface Cost {
	id: string;
	fkTicketID: string;
	fkClientID: string;
	Description: string;
	CostNotes?: string;
	fkCostTypeID: string;
	fkTaxRateID: string;
	Amount: number;
	DateCostIncurred: string;
	fkInvoiceID?: string;
	Balance: number;
	WriteOffAmount: number;
	ynDeleted: boolean;
	ynDeletedWithTicket: boolean;
}

export type CostInput = Omit<Cost, "id">;
