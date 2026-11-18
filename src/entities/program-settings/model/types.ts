export interface ProgramSettings {
	id: string;
	CompanyName?: string;
	CompanyNameLegal?: string;
	Customer?: string;
	CompanyGST?: string;
	LetterHeadFile?: string;
	LetterHeadBottom?: string;
	ClientLetterBottom?: string;
	InvoiceBottomPayable?: string;
	SignatureFile?: string;
	"11BDefaultAgentName"?: string;
	CompanyCityForAff?: string;
	DefaultCity?: string;
	CompanyBankName?: string;
	LoginTimeoutMin: number;
	DaysChequeClears: number;
	CurrentCourtCosts?: number;
	ynPaoloLetterStyle: boolean;
	ynShowFileNumber: boolean;
	fkTaxRateID?: string;
	DefaultGen?: string;
	DefaultGenAccountCreditCard?: string;
	DefaultTrust?: string;
	DefaultTrustAccountCreditCard?: string;
	VisaPercent?: number;
	MCPercent?: number;
	AmexPercent?: number;
	fkCompanyInstallID?: string;
}

export type ProgramSettingsInput = Omit<ProgramSettings, "id">;
