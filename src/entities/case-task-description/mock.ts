import type { CaseTaskDescription } from "./model/types";

// fkBillableDescriptionID: BillableItem ids bli-0001 ... bli-0006 (owner: billing; the ids are agreed here, billing must create them).
// fkDefaultUserID: usr-0011 is the deactivated user of the user mock (default user no longer active, BR-TSK-07).
// [description, billable item, default user, active, deleted]
type Row = [string, string | undefined, string | undefined, boolean, boolean];

const ROWS: Row[] = [
	["Request disclosure", "bli-0001", "usr-0002", true, false],
	["Review disclosure package", undefined, "usr-0003", true, false],
	["File notice of intention to appear", "bli-0002", "usr-0002", true, false],
	["Prepare Form 3", "bli-0003", "usr-0004", true, false],
	["Call client re: trial date", undefined, "usr-0002", true, false],
	["Prepare trial brief", "bli-0004", "usr-0005", true, false],
	["Send introduction letter", undefined, "usr-0002", true, false],
	["Request interpreter", undefined, "usr-0006", true, false],
	["File motion to extend", "bli-0005", "usr-0003", true, false],
	["Obtain officer notes", undefined, undefined, false, false],
	["Follow up with prosecutor", undefined, "usr-0011", true, false],
	["Prepare appeal materials", "bli-0006", "usr-0001", true, false],
	["Confirm payment plan", undefined, "usr-0007", false, false],
	["Old filing reminder", undefined, undefined, false, true],
];

export const mockCaseTaskDescriptions: CaseTaskDescription[] = ROWS.map(
	([text, billable, user, active, deleted], i) => ({
		id: `ctd-${String(i + 1).padStart(4, "0")}`,
		CaseTaskDescription: text,
		...(billable ? { fkBillableDescriptionID: billable } : {}),
		...(user ? { fkDefaultUserID: user } : {}),
		ynActive: active,
		ynDeleted: deleted,
	}),
);
