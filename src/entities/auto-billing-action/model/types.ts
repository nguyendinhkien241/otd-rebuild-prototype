export const AutoBillingActionSystemCodeValues = [
	"early-resolution",
	"adjournment",
	"set-date",
] as const;
export type AutoBillingActionSystemCode =
	(typeof AutoBillingActionSystemCodeValues)[number];
export const AutoBillingActionSystemCodeLabels: Record<
	AutoBillingActionSystemCode,
	string
> = {
	"early-resolution": "Court Appearance (Early Resolution)",
	adjournment: "Court Appearance (Adjournment)",
	"set-date": "Court Appearance (Set date)",
};

export interface AutoBillingAction {
	id: string;
	Description: string;
	SystemCode: AutoBillingActionSystemCode;
}

export type AutoBillingActionInput = Omit<AutoBillingAction, "id">;
