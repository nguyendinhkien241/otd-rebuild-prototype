import type { ProgramSettings } from "./model/types";

export const mockProgramSettings: ProgramSettings[] = [
	{
		id: "pgs-0001",
		CompanyName: "Ontario Traffic Defence",
		CompanyNameLegal: "OTD Paralegal Services Inc.",
		Customer: "OTD Paralegal Services",
		CompanyGST: "123456789RT0001",
		LetterHeadFile: "otd-letterhead.png",
		LetterHeadBottom:
			"Licensed by the Law Society of Ontario\nServing the Greater Toronto Area",
		ClientLetterBottom:
			"If you have any questions about this letter, please call our office.",
		InvoiceBottomPayable:
			"Please make cheques payable to OTD Paralegal Services Inc.\nMail to: 250 Bay Street, Suite 1400, Toronto, ON M5J 2N1\nE-transfer: payments@otd.example (password: otdpay2026)",
		SignatureFile: "paolo-signature.png",
		"11BDefaultAgentName": "Paolo Ricci",
		CompanyCityForAff: "City of Toronto",
		DefaultCity: "Toronto",
		CompanyBankName: "Royal Maple Bank",
		LoginTimeoutMin: 30,
		DaysChequeClears: 5,
		CurrentCourtCosts: 5,
		ynPaoloLetterStyle: false,
		ynShowFileNumber: true,
		fkTaxRateID: "tax-0001",
		DefaultGen: "bka-0001",
		DefaultGenAccountCreditCard: "bka-0002",
		DefaultTrust: "bka-0003",
		DefaultTrustAccountCreditCard: "bka-0004",
		VisaPercent: 2.75,
		MCPercent: 2.75,
		AmexPercent: 3.5,
		// The office's own AgentCompany (subcontracting skips it).
		fkCompanyInstallID: "agc-0005",
	},
];
