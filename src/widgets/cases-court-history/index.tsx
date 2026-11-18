"use client";

import { useMemo } from "react";
import type { Case } from "@/entities/case";
import { type CourtHistory, useCourtHistories } from "@/entities/court-history";
import { useTicketTypes } from "@/entities/ticket-type";
import { useCaseLookups } from "@/features/cases-core";
import { formatTime } from "@/shared/lib/format";
import { useDialogParam } from "@/shared/lib/use-dialog-param";
import {
	Button,
	type Column,
	DataTable,
	DateCell,
	Dialog,
	DialogBody,
	DialogFooter,
	EmptyState,
} from "@/shared/ui";

const SLUG = "cases-court-history";

/** Court History (SCR-CASE-04): the earlier court dates of the Case, newest first. Read only, every role.
 *  Rows stay one line high: long text is cut with "…" and shown in full in the cell's `title`. */
export function CasesCourtHistoryDialog({ caseRow }: { caseRow: Case }) {
	const dialog = useDialogParam(SLUG);
	const histories = useCourtHistories();
	const types = useTicketTypes();
	const lookups = useCaseLookups();
	const rows = useMemo(
		() =>
			histories
				.filter((h) => h.fkTicketFileNumberID === caseRow.id)
				.sort((a, b) => b.CourtDate.localeCompare(a.CourtDate)),
		[histories, caseRow.id],
	);
	const agentName = (id: string | undefined) =>
		lookups.agentOptions.find((a) => a.id === id)?.label ?? "";
	// `Type` holds a TicketType id (older rows may hold the label itself)
	const typeLabel = (t: string | undefined) =>
		types.find((x) => x.id === t)?.Description ?? t ?? "";
	const columns: Column<CourtHistory>[] = [
		{
			id: "court-date",
			name: "Court Date",
			width: 140,
			isRowHeader: true,
			render: (r) => <DateCell value={r.CourtDate} />,
		},
		{ id: "time", name: "Time", width: 112, render: (r) => formatTime(r.Time) },
		{ id: "room", name: "Room", width: 96, render: (r) => r.Room ?? "" },
		{
			id: "type",
			name: "Appearance Type",
			width: 168,
			render: (r) => typeLabel(r.Type),
		},
		{
			id: "attended",
			name: "Client Attended",
			width: 148,
			render: (r) => (r.ynClientAttend ? "Yes" : "No"),
		},
		{
			id: "agent",
			name: "Handling Agent",
			width: 200,
			render: (r) => agentName(r.fkAgentAppearingID),
		},
		{ id: "notes", name: "Notes", render: (r) => r.NOTES ?? "" },
	];
	return (
		<Dialog
			data-testid="dlg-cases-court-history"
			isOpen={dialog.isOpen}
			onOpenChange={dialog.onOpenChange}
			size="xl"
			slug={SLUG}
			title={`Court History · Case ${caseRow.FileNumber}`}
		>
			<DialogBody slug={SLUG}>
				<DataTable
					aria-label="Court History"
					columns={columns}
					data-testid="tbl-cases-court-history"
					empty={
						<EmptyState
							data-testid="cases-court-history-empty"
							title="No previous court dates."
						/>
					}
					getRowId={(r) => r.id}
					rowDataAttrs={(r) => ({
						"data-row": "court-history",
						"data-court-date": r.CourtDate,
					})}
					rows={rows}
				/>
			</DialogBody>
			<DialogFooter>
				<Button
					data-testid="cases-court-history-btn-close"
					onPress={dialog.close}
					variant="secondary"
				>
					Close
				</Button>
			</DialogFooter>
		</Dialog>
	);
}
