import type { FinancialReport } from "./model/types";

const DAY = 86_400_000;
const d = (n: number) =>
	new Date(Date.now() + n * DAY).toISOString().slice(0, 10);

type Expenses = [number, number, number, number, number, number];

function report(
	id: string,
	client: string,
	ago: number,
	income: number,
	spouse: number,
	exp: Expenses,
	rest: Partial<FinancialReport>,
): FinancialReport {
	const [rent, support, car, cards, loans, other] = exp;
	return {
		id,
		fkClientID: client,
		DateCompleted: d(ago),
		NetMonthlyIncome: income,
		SpousesIncome: spouse,
		CombinedIncome: income + spouse, // computed on save (D-CLI-30)
		RentMortgage: rent,
		SupportPayments: support,
		CarPayment: car,
		CreditCards: cards,
		Loans: loans,
		Other: other,
		TotalMonthly: rent + support + car + cards + loans + other,
		...rest,
	};
}

// One report per client at most (VAL-CLI-04).
export const mockFinancialReports: FinancialReport[] = [
	report("fnr-0001", "cli-0001", -58, 4200, 0, [1850, 0, 420, 300, 150, 200], {
		Age: 34,
		MaritalStatus: "Single",
		NumDependantsChildren: 0,
		EmploymentType: "Full time",
		OccupationAndPosition: "Software developer",
		Source: "Salary",
		StatusInsured: true,
		StatusSold: false,
		StatusParked: false,
		VehicleValue: 14500,
		InsuranceHistory:
			"Insured with the same company since 2019, no cancellations.",
		ClientAwareInsuranceCancelled: false,
		ReasonVehicleDriven: "Commute to work.",
	}),
	report(
		"fnr-0002",
		"cli-0002",
		-118,
		3100,
		2600,
		[2100, 450, 380, 600, 0, 250],
		{
			Age: 41,
			MaritalStatus: "Married",
			NumDependantsChildren: 2,
			Ages: "9, 12",
			EmploymentType: "Full time",
			OccupationAndPosition: "Warehouse supervisor",
			Source: "Salary",
			SpousesOccupation: "Dental assistant",
			StatusInsured: true,
			VehicleValue: 9800,
			OtherInformation: "Needs a payment plan for the fees.",
		},
	),
	report("fnr-0003", "cli-0004", -365, 2400, 0, [1300, 0, 0, 120, 0, 90], {
		Age: 52,
		MaritalStatus: "Divorced",
		NumDependantsChildren: 1,
		Ages: "17",
		EmploymentType: "Part time",
		OccupationAndPosition: "Courier",
		Source: "Wages and tips",
		StatusInsured: true,
		StatusParked: true,
		VehicleValue: 4200,
	}),
	report("fnr-0004", "cli-0007", -198, 5200, 0, [2400, 0, 650, 900, 300, 150], {
		Age: 29,
		MaritalStatus: "Single",
		NumDependantsChildren: 0,
		EmploymentType: "Contract",
		OccupationAndPosition: "Driver",
		Source: "Contract pay",
		StatusInsured: false,
		StatusSold: true,
		VehicleValue: 0,
		InsuranceHistory: "Policy cancelled in March for late payment.",
		ClientAwareInsuranceCancelled: true,
		ReasonVehicleDriven: "Drove a friend's car to a delivery.",
		OtherInformation: "Vehicle was sold after the ticket was issued.",
	}),
	report(
		"fnr-0005",
		"cli-0013",
		-240,
		3800,
		1900,
		[2200, 0, 500, 250, 0, 300],
		{
			Age: 47,
			MaritalStatus: "Married",
			NumDependantsChildren: 3,
			Ages: "6, 10, 14",
			EmploymentType: "Full time",
			OccupationAndPosition: "Machinist",
			Source: "Salary",
			SpousesOccupation: "Retail manager",
			StatusInsured: true,
			VehicleValue: 18200,
		},
	),
	report("fnr-0006", "cli-0024", -330, 2900, 0, [1500, 300, 0, 80, 200, 60], {
		Age: 38,
		MaritalStatus: "Separated",
		NumDependantsChildren: 1,
		Ages: "5",
		EmploymentType: "Full time",
		OccupationAndPosition: "Nurse aide",
		Source: "Salary",
		StatusInsured: true,
		VehicleValue: 7600,
	}),
	report("fnr-0007", "cli-0036", -2, 6100, 0, [2800, 0, 700, 400, 0, 100], {
		Age: 31,
		MaritalStatus: "Common-law",
		NumDependantsChildren: 0,
		EmploymentType: "Full time",
		OccupationAndPosition: "Project coordinator",
		Source: "Salary",
		StatusInsured: true,
		VehicleValue: 22000,
	}),
];
