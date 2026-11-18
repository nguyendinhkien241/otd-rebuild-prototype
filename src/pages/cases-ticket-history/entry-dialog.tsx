"use client";

import { parseDate } from "@internationalized/date";
import { useState } from "react";
import {
	type ReportHistory,
	updateReportHistory,
} from "@/entities/report-history";
import { type SnapShot, updateSnapShot } from "@/entities/snap-shot";
import {
	DatePicker,
	type DateValue,
	FieldSpan,
	FormDialog,
	FormSection,
	TextField,
	toast,
} from "@/shared/ui";

/** "Rename" of a file row: one required field, "Report Name" (BR-CASE-31). */
export function RenameDialog({
	snapshot,
	onClose,
}: {
	snapshot: SnapShot;
	onClose: () => void;
}) {
	const [name, setName] = useState(snapshot.ReportName);
	const [missing, setMissing] = useState(false);
	return (
		<FormDialog
			errors={
				missing
					? [
							{
								field: "input-ticket-history-report-name",
								label: "Report Name",
							},
						]
					: []
			}
			isOpen
			onOpenChange={(open) => {
				if (!open) onClose();
			}}
			onSubmit={() => {
				if (!name.trim()) {
					setMissing(true);
					return;
				}
				updateSnapShot(snapshot.id, { ReportName: name.trim() });
				toast.success("File renamed");
				onClose();
			}}
			size="md"
			slug="cases-rename"
			submitLabel="Rename"
			title="Rename File"
		>
			<FormSection>
				<FieldSpan span={6}>
					<TextField
						data-testid="input-ticket-history-report-name"
						isInvalid={missing}
						isRequired
						label="Report Name"
						onChange={setName}
						value={name}
					/>
				</FieldSpan>
			</FormSection>
		</FormDialog>
	);
}

/** "Mark as Sent" of a report log row: sets the sent flag, with an optional note. */
export function MarkSentDialog({
	entry,
	onClose,
}: {
	entry: ReportHistory;
	onClose: () => void;
}) {
	const [notes, setNotes] = useState(entry.Notes ?? "");
	return (
		<FormDialog
			isOpen
			onOpenChange={(open) => {
				if (!open) onClose();
			}}
			onSubmit={() => {
				updateReportHistory(entry.id, {
					ynFaxed: true,
					Notes: notes.trim() || undefined,
				});
				toast.success("Marked as sent");
				onClose();
			}}
			requiredNote={false}
			size="md"
			slug="cases-mark-sent"
			submitLabel="Mark as Sent"
			title="Mark as Sent"
		>
			<FormSection>
				<FieldSpan span={6}>
					<TextField
						data-testid="input-ticket-history-notes"
						label="Notes"
						multiline
						onChange={setNotes}
						value={notes}
					/>
				</FieldSpan>
			</FormSection>
		</FormDialog>
	);
}

/** "Edit" of a report log row (ROLE-ADMIN): Date, Report Name (required), Notes. */
export function EntryEditDialog({
	entry,
	onClose,
}: {
	entry: ReportHistory;
	onClose: () => void;
}) {
	const [date, setDate] = useState<DateValue | null>(
		entry.Date ? parseDate(entry.Date.slice(0, 10)) : null,
	);
	const [name, setName] = useState(entry.ReportName);
	const [notes, setNotes] = useState(entry.Notes ?? "");
	const [missing, setMissing] = useState(false);
	return (
		<FormDialog
			errors={
				missing
					? [{ field: "input-ticket-history-entry-name", label: "Report Name" }]
					: []
			}
			isOpen
			onOpenChange={(open) => {
				if (!open) onClose();
			}}
			onSubmit={() => {
				if (!name.trim()) {
					setMissing(true);
					return;
				}
				updateReportHistory(entry.id, {
					Date: date ? date.toString() : entry.Date,
					ReportName: name.trim(),
					Notes: notes.trim() || undefined,
				});
				toast.success("Entry saved");
				onClose();
			}}
			size="md"
			slug="cases-entry-edit"
			submitLabel="Save"
			title="Edit Report Log Entry"
		>
			<FormSection>
				<FieldSpan span={3}>
					<DatePicker
						data-testid="input-ticket-history-entry-date"
						label="Date"
						onChange={setDate}
						value={date}
					/>
				</FieldSpan>
				<FieldSpan span={3}>
					<TextField
						data-testid="input-ticket-history-entry-name"
						isInvalid={missing}
						isRequired
						label="Report Name"
						onChange={setName}
						value={name}
					/>
				</FieldSpan>
				<FieldSpan span={6}>
					<TextField
						data-testid="input-ticket-history-entry-notes"
						label="Notes"
						multiline
						onChange={setNotes}
						value={notes}
					/>
				</FieldSpan>
			</FormSection>
		</FormDialog>
	);
}
