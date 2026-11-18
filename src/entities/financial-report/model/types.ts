export interface FinancialReport {
	id: string;
	fkClientID: string;
	DateCompleted: string;
	Age?: number;
	MaritalStatus?: string;
	NumDependantsChildren?: number;
	Ages?: string;
	EmploymentType?: string;
	OccupationAndPosition?: string;
	NetMonthlyIncome?: number;
	Source?: string;
	SpousesIncome?: number;
	SpousesOccupation?: string;
	CombinedIncome?: number;
	RentMortgage?: number;
	SupportPayments?: number;
	CarPayment?: number;
	CreditCards?: number;
	Loans?: number;
	Other?: number;
	TotalMonthly?: number;
	StatusSold?: boolean;
	StatusInsured?: boolean;
	StatusParked?: boolean;
	VehicleValue?: number;
	InsuranceHistory?: string;
	ClientAwareInsuranceCancelled?: boolean;
	ReasonVehicleDriven?: string;
	OtherInformation?: string;
}

export type FinancialReportInput = Omit<FinancialReport, "id">;
