import type { LetterTemplate } from "./model/types";

const DAY = 86_400_000;
const d = (n: number) =>
	new Date(Date.now() + n * DAY).toISOString().slice(0, 10);

// One template per client letter type, DOC-CASE-01 ... DOC-CASE-22 (BR-CASE-47).
// The placeholders in [square brackets] stand for the insert variables of the template.
const TYPES = [
	"Trial Notice",
	"Signed With Court Date",
	"ERM Awaiting Date",
	"FA Adjourned",
	"NIA Filed No Resolution",
	"CSS Funds",
	"Frivolous Appeal Direction",
	"Lost Contact",
	"Motion ER",
	"Auth MTO",
	"Balance Owing",
	"Missing Documents",
	"Disclosure Received",
	"Introduction",
	"Trial Notice Received",
	"Fine Extension",
	"Trial Adjourned",
	"Letter to Prosecutor",
	"Appeals 7A MTO",
	"Disposition",
	"Non-Engagement",
	"Payment Plan",
];

export const mockLetterTemplates: LetterTemplate[] = TYPES.map((type, i) => ({
	id: `ltp-${String(i + 1).padStart(4, "0")}`,
	ReportType: type,
	TemplateBody: `Dear [Client Name],\n\nRe: ticket [POT], file [File Number], [Court Name].\n\n[${type} text of the letter]\n\nYours truly,\n[User Signature Line]`,
	// Most templates keep the first version; a few were edited by an administrator.
	DateModified: `${d(i % 5 === 0 ? -(30 + i) : -400)}T${i % 5 === 0 ? "11:05:00" : "09:00:00"}`,
	fkUserID: i % 5 === 0 ? "usr-0001" : "usr-0010",
}));
