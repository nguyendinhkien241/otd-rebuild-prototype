export interface BillingCompany {
	id: string;
	CompanyName: string;
	CompanyAddress?: string;
	ContactName?: string;
	Phone?: string;
	Ext?: string;
	Fax?: string;
	CVORNumber?: string;
	Notes?: string;
	ynIsActive: boolean;
	ynDeleted: boolean;
}

export type BillingCompanyInput = Omit<BillingCompany, "id">;
