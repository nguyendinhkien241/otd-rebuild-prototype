"use client";

import { Plus } from "lucide-react";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { useMemo, useState } from "react";
import { logAudit } from "@/entities/audit-entry";
import { useCases } from "@/entities/case";
import {
	type ReportHistory,
	updateReportHistory,
	useReportHistories,
} from "@/entities/report-history";
import {
	openSnapshot,
	type SnapShot,
	updateSnapShot,
	useSnapShots,
} from "@/entities/snap-shot";
import { updateTicket, useTickets } from "@/entities/ticket";
import { useUsers } from "@/entities/user";
import {
	caseHref,
	caseTicketHref,
	useCaseTickets,
} from "@/features/cases-core";
import { formatDateTime } from "@/shared/lib/format";
import { useSession } from "@/shared/lib/session";
import {
	Badge,
	Button,
	type Column,
	DataTable,
	DateCell,
	EmptyState,
	FieldSpan,
	FormSection,
	PageBody,
	PageHeader,
	ReasonDialog,
	type Selection,
	type SortDescriptor,
	TextField,
	toast,
} from "@/shared/ui";
import { EntryEditDialog, MarkSentDialog, RenameDialog } from "./entry-dialog";
import { NewFromFileDialog } from "./new-from-file";

/** `/cases/[id]/ticket-history` (SCR-CASE-07): the files and the document log of one ticket. */
export default function CasesTicketHistoryPage() {
	const router = useRouter();
	const params = useSearchParams();
	const id = useParams<{ id: string }>()?.id;
	const session = useSession();
	const isAdmin = session?.role === "ROLE-ADMIN";
	const userId = session?.id ?? "";
	const kase = useCases().find((c) => c.id === id && !c.ynDeleted);
	const caseTickets = useCaseTickets(id);
	const allTickets = useTickets();
	const snapshots = useSnapShots();
	const logs = useReportHistories();
	const users = useUsers();

	const ticket =
		caseTickets.find((t) => t.id === params?.get("ticket")) ?? caseTickets[0];
	const [attaching, setAttaching] = useState(false);
	const [renaming, setRenaming] = useState<SnapShot | null>(null);
	const [deletingFile, setDeletingFile] = useState<SnapShot | null>(null);
	const [markSent, setMarkSent] = useState<ReportHistory | null>(null);
	const [editing, setEditing] = useState<ReportHistory | null>(null);
	const [selected, setSelected] = useState<Set<string>>(new Set());
	const [deletingEntries, setDeletingEntries] = useState(false);
	const [updates, setUpdates] = useState<string | null>(null);

	// both lists start newest first; the date column can flip the order
	const [fileSort, setFileSort] = useState<SortDescriptor>({
		column: "created",
		direction: "descending",
	});
	const [logSort, setLogSort] = useState<SortDescriptor>({
		column: "date",
		direction: "descending",
	});
	const files = useMemo(() => {
		const dir = fileSort.direction === "ascending" ? 1 : -1;
		const key = (s: SnapShot) => `${s.DateCreated}T${s.TimeCreated}`;
		return snapshots
			.filter((s) => s.fkTicketID === ticket?.id && !s.ynDeleted)
			.sort((a, b) => dir * key(a).localeCompare(key(b)));
	}, [snapshots, ticket?.id, fileSort]);
	const entries = useMemo(() => {
		const dir = logSort.direction === "ascending" ? 1 : -1;
		return logs
			.filter((l) => l.fkTicketID === ticket?.id && !l.ynDeleted)
			.sort((a, b) => dir * a.Date.localeCompare(b.Date));
	}, [logs, ticket?.id, logSort]);

	if (!kase || !ticket)
		return (
			<PageBody data-testid="page-cases-ticket-history">
				<PageHeader
					breadcrumbs={[{ label: "Cases", href: "/cases" }]}
					title="Ticket History"
				/>
				<EmptyState
					data-testid="cases-ticket-history-unavailable"
					title={
						kase ? "No tickets on this case." : "This case is not available."
					}
				/>
			</PageBody>
		);

	const userName = (uid: string) =>
		users.find((u) => u.id === uid)?.FullName ?? "";
	const fileColumns: Column<SnapShot>[] = [
		{
			id: "report-name",
			name: "Report Name",
			wrap: true,
			isRowHeader: true,
			render: (s) => s.ReportName,
		},
		{
			id: "created",
			name: "Created",
			width: 200,
			allowsSorting: true,
			render: (s) => formatDateTime(`${s.DateCreated}T${s.TimeCreated}`),
		},
		{
			id: "created-by",
			name: "Created By",
			width: 180,
			render: (s) => userName(s.fkUserID),
		},
	];
	const logColumns: Column<ReportHistory>[] = [
		{
			id: "date",
			name: "Date",
			width: 140,
			allowsSorting: true,
			isRowHeader: true,
			render: (l) => <DateCell value={l.Date} />,
		},
		{
			id: "report-name",
			name: "Report Name",
			wrap: true,
			render: (l) => l.ReportName,
		},
		{
			id: "sent",
			name: "Sent",
			width: 112,
			render: (l) => (
				<Badge tone={l.ynFaxed ? "open" : "neutral"}>
					{l.ynFaxed ? "Sent" : "Not sent"}
				</Badge>
			),
		},
		{ id: "user", name: "User", width: 180, render: (l) => l.Username ?? "" },
		{ id: "notes", name: "Notes", wrap: true, render: (l) => l.Notes ?? "" },
	];

	const sameClient = allTickets.filter(
		(t) => t.fkClientID === ticket.fkClientID && !t.ynDeleted,
	);
	const noneSelected = selected.size === 0;
	const notes = updates ?? ticket.Updates ?? "";

	return (
		<PageBody data-testid="page-cases-ticket-history">
			<PageHeader
				breadcrumbs={[
					{ label: "Cases", href: "/cases" },
					{ label: String(kase.FileNumber), href: caseHref(kase.id) },
					{ label: "Ticket History" },
				]}
				meta={`Ticket ${ticket.POT}`}
				primary={
					<Button
						data-testid="cases-ticket-history-btn-new-from-file"
						onPress={() => setAttaching(true)}
						variant="primary"
					>
						<Plus aria-hidden="true" className="-ml-1 size-4" strokeWidth={2} />
						New From File
					</Button>
				}
				secondary={[
					<Button
						data-testid="cases-ticket-history-btn-report"
						key="report"
						onPress={() => toast.success("PDF ready")}
						variant="secondary"
					>
						Case History Report
					</Button>,
					<Button
						data-testid="cases-ticket-history-btn-back"
						key="back"
						onPress={() => router.push(caseTicketHref(kase.id, ticket.id))}
						variant="ghost"
					>
						Back to ticket
					</Button>,
				]}
				title="Ticket History"
			/>
			<div className="flex flex-col gap-8">
				<section aria-label="Files">
					<h2 className="text-body text-fg mb-3 font-semibold">Files</h2>
					<DataTable
						aria-label="Files"
						columns={fileColumns}
						data-testid="tbl-ticket-history-files"
						empty={
							<EmptyState
								data-testid="ticket-history-files-empty"
								title="No files for this ticket yet."
							/>
						}
						getRowId={(s) => s.id}
						onRowAction={(s) => openSnapshot(s.id)}
						onSortChange={setFileSort}
						rowActions={[
							{
								id: "rename",
								label: "Rename",
								"data-testid": "cases-ticket-history-btn-rename",
								onAction: setRenaming,
							},
							{
								id: "open",
								label: "Open",
								"data-testid": "cases-ticket-history-btn-open",
								onAction: (s) => openSnapshot(s.id),
							},
							{
								id: "delete-file",
								label: "Delete File",
								danger: true,
								"data-testid": "cases-ticket-history-btn-delete-file",
								isDisabled: (s) => !s.fkDocumentTypeID,
								disabledReason: () => "Issued documents cannot be deleted.",
								onAction: setDeletingFile,
							},
						]}
						rowDataAttrs={(s) => ({
							"data-row": "snapshot",
							"data-snapshot-id": s.id,
						})}
						rows={files}
						sortDescriptor={fileSort}
					/>
				</section>
				<section aria-label="Report log">
					<h2 className="text-body text-fg mb-3 font-semibold">Report log</h2>
					<DataTable
						aria-label="Report log"
						columns={logColumns}
						data-testid="tbl-ticket-history-log"
						dependencies={[selected]}
						empty={
							<EmptyState
								data-testid="ticket-history-log-empty"
								title="No report log entries yet."
							/>
						}
						getRowId={(l) => l.id}
						onSelectionChange={(keys: Selection) =>
							setSelected(
								keys === "all"
									? new Set(entries.map((e) => e.id))
									: new Set([...keys].map(String)),
							)
						}
						onSortChange={setLogSort}
						rowActions={[
							{
								id: "mark-sent",
								label: "Mark as Sent",
								"data-testid": "cases-ticket-history-btn-mark-sent",
								isHidden: (l) => Boolean(l.ynFaxed),
								onAction: setMarkSent,
							},
							{
								id: "edit-entry",
								label: "Edit",
								"data-testid": "cases-ticket-history-btn-edit-entry",
								isHidden: () => !isAdmin,
								onAction: setEditing,
							},
						]}
						rowDataAttrs={(l) => ({
							"data-row": "report-history",
							"data-report-id": l.id,
						})}
						rows={entries}
						selectedKeys={selected}
						selectionMode={isAdmin ? "multiple" : "none"}
						sortDescriptor={logSort}
						toolbarStart={
							isAdmin ? (
								<Button
									data-testid="cases-ticket-history-btn-delete-selected"
									disabledReason={
										noneSelected ? "Select at least one entry." : undefined
									}
									isDisabled={noneSelected}
									onPress={() => setDeletingEntries(true)}
									variant="danger"
								>
									Delete Selected
								</Button>
							) : undefined
						}
					/>
				</section>
			</div>
			<form
				className="mt-8"
				noValidate
				onSubmit={(e) => {
					e.preventDefault();
					updateTicket(ticket.id, { Updates: notes.trim() || undefined });
					logAudit({
						entity: "Ticket",
						recordId: ticket.id,
						action: "Updated",
						field: "Updates",
						oldValue: ticket.Updates,
						newValue: notes,
						userId,
					});
					toast.success("Notes saved");
				}}
			>
				<FormSection title="Notes">
					<FieldSpan span={6}>
						<TextField
							data-testid="input-ticket-history-updates"
							label="Changes Made to Ticket Information"
							multiline
							onChange={setUpdates}
							value={notes}
						/>
					</FieldSpan>
					<FieldSpan span={6}>
						<Button
							data-testid="cases-ticket-history-btn-save-notes"
							type="submit"
							variant="secondary"
						>
							Save
						</Button>
					</FieldSpan>
				</FormSection>
			</form>

			{attaching ? (
				<NewFromFileDialog
					onClose={() => setAttaching(false)}
					sameClientTickets={sameClient}
					ticket={ticket}
				/>
			) : null}
			{renaming ? (
				<RenameDialog onClose={() => setRenaming(null)} snapshot={renaming} />
			) : null}
			{markSent ? (
				<MarkSentDialog entry={markSent} onClose={() => setMarkSent(null)} />
			) : null}
			{editing ? (
				<EntryEditDialog entry={editing} onClose={() => setEditing(null)} />
			) : null}
			<ReasonDialog
				confirmLabel="Delete File"
				isOpen={deletingFile !== null}
				onConfirm={(reason) => {
					if (!deletingFile) return;
					updateSnapShot(deletingFile.id, { ynDeleted: true });
					logAudit({
						entity: "SnapShot",
						recordId: deletingFile.id,
						action: "Soft-deleted",
						reason,
						userId,
					});
					toast.success("File deleted");
				}}
				onOpenChange={(open) => {
					if (!open) setDeletingFile(null);
				}}
				slug="cases-file-delete"
				title="Delete File"
				tone="danger"
			/>
			<ReasonDialog
				confirmLabel="Delete Entries"
				isOpen={deletingEntries}
				onConfirm={(reason) => {
					for (const entryId of selected) {
						updateReportHistory(entryId, { ynDeleted: true });
						logAudit({
							entity: "ReportHistory",
							recordId: entryId,
							action: "Soft-deleted",
							reason,
							userId,
						});
					}
					setSelected(new Set());
					toast.success("Entries deleted");
				}}
				onOpenChange={setDeletingEntries}
				slug="cases-entries-delete"
				title="Delete Entries"
				tone="danger"
			/>
		</PageBody>
	);
}
