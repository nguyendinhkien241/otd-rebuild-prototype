import { createReportHistory } from "@/entities/report-history";
import { allSnapShots, createSnapShot } from "@/entities/snap-shot";

const pad = (n: number) => String(n).padStart(2, "0");

/** "NIA (Notice of Intention to Appear)" -> "nia-notice-of-intention-to-appear". */
export function reportCode(name: string): string {
	return name
		.toLowerCase()
		.replace(/[^a-z0-9]+/g, "-")
		.replace(/^-|-$/g, "");
}

/** Prototype stand-in for generating a PDF (INT-PDF does not exist): stores the SnapShot of the paper and, when
 *  `log` is set, its ReportHistory line (REQ-CASE-21, 22). Returns the SnapShot. */
export function issuePaper(input: {
	ticketId: string;
	reportName: string;
	reportCode?: string;
	userId: string;
	userName: string;
	log?: boolean;
}) {
	const now = new Date();
	const next = allSnapShots().reduce((m, s) => Math.max(m, s.FileName), 0) + 1;
	const code = input.reportCode ?? reportCode(input.reportName);
	const snap = createSnapShot({
		fkTicketID: input.ticketId,
		FileName: next,
		FileNameFull: `${code}-${next}.pdf`,
		ReportName: input.reportName,
		ReportCode: code,
		DateCreated: `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`,
		TimeCreated: `${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`,
		ynIsPDF: true,
		fkUserID: input.userId,
		ynDeleted: false,
	});
	if (input.log !== false)
		createReportHistory({
			fkTicketID: input.ticketId,
			Date: snap.DateCreated,
			ReportName: input.reportName,
			ynFaxed: false,
			Username: input.userName,
			ynDeleted: false,
		});
	return snap;
}
