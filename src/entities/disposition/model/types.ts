export interface Disposition {
	id: string;
	Description: string;
	SystemCode?: DispositionSystemCode;
	ynIsActive: boolean;
	ynDeleted: boolean;
}

export type DispositionInput = Omit<Disposition, "id">;

export const DispositionSystemCodeValues = [
	"guilty-at-trial",
	"sia",
	"guilty-plea",
	"not-retained",
	"no-go",
	"cnf",
	"motion",
] as const;
export type DispositionSystemCode =
	(typeof DispositionSystemCodeValues)[number];
export const DispositionSystemCodeLabels: Record<
	DispositionSystemCode,
	string
> = {
	"guilty-at-trial": "Guilty At Trial",
	sia: "SIA",
	"guilty-plea": "Guilty Plea",
	"not-retained": "Not Retained",
	"no-go": "No Go",
	cnf: "CNF",
	motion: "Motion",
};
