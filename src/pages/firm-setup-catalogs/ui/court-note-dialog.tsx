"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { logAudit } from "@/entities/audit-entry";
import { useCourts } from "@/entities/court";
import {
	createCourtNote,
	getCourtNote,
	updateCourtNote,
	useCourtNotes,
} from "@/entities/court-note";
import { useUsers } from "@/entities/user";
import { type FieldIssue, useFieldIssues } from "@/features/firm-setup-core";
import { formatDateTime } from "@/shared/lib/format";
import { useSession } from "@/shared/lib/session";
import { useDialogParam } from "@/shared/lib/use-dialog-param";
import {
	ConfirmDialog,
	FieldSpan,
	FormDialog,
	FormSection,
	ReadOnlyField,
	TextField,
	toast,
} from "@/shared/ui";

const SLUG = "firm-setup-court-note";
const FIRST_COURT = "crt-0001";

const pad = (n: number) => String(n).padStart(2, "0");
const nowStamp = () => {
	const d = new Date();
	return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
};

/** Add a note to a court (both roles); ROLE-ADMIN also edits or deletes one (REQ-FIRM-16, BR-FIRM-34).
 *  `?dialog=firm-setup-court-note&court=<crt>[&note=<cnt>]`; every way out returns to the Notes tab of the court. */
export function CourtNoteDialog() {
	const dialog = useDialogParam(SLUG, { clear: ["court", "note"] });
	const params = useSearchParams();
	const role = useSession()?.role;
	if (!dialog.isOpen) return null;
	const court = params?.get("court") ?? FIRST_COURT;
	const note = params?.get("note") ?? undefined;
	return (
		<NoteForm
			court={court}
			isAdmin={role === "ROLE-ADMIN"}
			key={`${court}-${note ?? "new"}`}
			noteId={note}
		/>
	);
}

function NoteForm({
	court,
	noteId,
	isAdmin,
}: {
	court: string;
	noteId: string | undefined;
	isAdmin: boolean;
}) {
	const router = useRouter();
	const pathname = usePathname() ?? "";
	const userId = useSession()?.id ?? "";
	useCourtNotes();
	const users = useUsers();
	const courtName = useCourts().find((c) => c.id === court)?.CourtName ?? court;
	const existing = noteId ? getCourtNote(noteId) : undefined;
	const [text, setText] = useState(existing?.NoteText ?? "");
	const [saving, setSaving] = useState(false);
	const [deleting, setDeleting] = useState(false);
	const issues = useFieldIssues();

	const backUrl = `${pathname}?${new URLSearchParams({
		dialog: "firm-setup-catalog-item",
		catalog: "court",
		id: court,
		tab: "notes",
	})}`;
	const back = () => router.replace(backUrl);

	// only ROLE-ADMIN edits a note: staff who open that URL go back to the list
	useEffect(() => {
		if (noteId && !isAdmin) router.replace(backUrl);
	}, [noteId, isAdmin, router, backUrl]);
	if (noteId && !isAdmin) return null;

	const submit = () => {
		const found: Record<string, FieldIssue> = {};
		if (!text.trim())
			found.text = { field: "input-court-note-text", label: "Note" };
		issues.replace(found);
		if (Object.keys(found).length) return;
		setSaving(true);
		const value = text.trim();
		if (existing) {
			updateCourtNote(existing.id, { NoteText: value });
			logAudit({
				entity: "CourtNote",
				recordId: existing.id,
				action: "Updated",
				field: "Note",
				oldValue: existing.NoteText,
				newValue: value,
				userId,
			});
		} else {
			createCourtNote({
				fkCourtID: court,
				NoteText: value,
				fkUserID: userId,
				DateEntered: nowStamp(),
				ynDeleted: false,
			});
		}
		toast.success("Note saved");
		back();
	};

	return (
		<>
			<FormDialog
				errors={issues.summary}
				isOpen
				isPending={saving}
				onDelete={existing && isAdmin ? () => setDeleting(true) : undefined}
				onOpenChange={(open) => {
					if (!open) back();
				}}
				onSubmit={submit}
				size="md"
				slug={SLUG}
				submitLabel="Save"
				title={`${existing ? "Edit" : "Add"} Note: ${courtName}`}
			>
				<FormSection>
					<FieldSpan span={6}>
						<TextField
							data-testid="input-court-note-text"
							{...issues.props("text")}
							isRequired
							label="Note"
							multiline
							onChange={(v) => {
								setText(v);
								issues.clear("text");
							}}
							rows={5}
							value={text}
						/>
					</FieldSpan>
					{existing ? (
						<>
							<FieldSpan span={3}>
								<ReadOnlyField label="Entered By">
									{users.find((u) => u.id === existing.fkUserID)?.FullName ??
										""}
								</ReadOnlyField>
							</FieldSpan>
							<FieldSpan span={3}>
								<ReadOnlyField label="Date Entered">
									{formatDateTime(existing.DateEntered)}
								</ReadOnlyField>
							</FieldSpan>
						</>
					) : null}
				</FormSection>
			</FormDialog>
			{existing ? (
				<ConfirmDialog
					confirmLabel="Delete"
					data-testid="dlg-court-note-delete"
					isOpen={deleting}
					message="Delete this note? It will no longer appear in the list."
					onConfirm={() => {
						updateCourtNote(existing.id, { ynDeleted: true });
						logAudit({
							entity: "CourtNote",
							recordId: existing.id,
							action: "Soft-deleted",
							oldValue: existing.NoteText,
							userId,
						});
						toast.success("Note deleted");
						back();
					}}
					onOpenChange={setDeleting}
					title="Delete Note"
					tone="danger"
				/>
			) : null}
		</>
	);
}
