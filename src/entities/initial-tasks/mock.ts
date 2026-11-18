import type { InitialTasks, InitialTasksTicketType } from "./model/types";

// Templates by ticket part. "Other", "Reopening", "Quebec", "USA" and "Criminal" have none (MSG_TSK_I01).
// [ticket part, description, number of days, deleted]
type Row = [InitialTasksTicketType, string, number, boolean];

const ROWS: Row[] = [
	["part1", "Send introduction letter", 1, false],
	["part1", "Request disclosure", 2, false],
	["part1", "File notice of intention to appear", 5, false],
	["part1", "Review disclosure package", 21, false],
	["part3", "Send introduction letter", 1, false],
	["part3", "Request disclosure", 2, false],
	["part3", "Prepare Form 3", 7, false],
	["part3", "Review disclosure package", 28, false],
	["mto", "Send introduction letter", 1, false],
	["mto", "Prepare appeal materials", 10, false],
	["appeal", "Send introduction letter", 0, false],
	["appeal", "Prepare appeal materials", 14, false],
	["appeal", "File motion to extend", 3, false],
	["part1", "Obtain officer notes", 10, true],
];

export const mockInitialTasks: InitialTasks[] = ROWS.map(
	([part, text, days, deleted], i) => ({
		id: `itk-${String(i + 1).padStart(4, "0")}`,
		TicketType: part,
		TaskDescription: text,
		NumberDays: days,
		ynDeleted: deleted,
	}),
);
