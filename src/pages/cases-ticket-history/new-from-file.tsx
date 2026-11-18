"use client";

import { useState } from "react";
import { useDocumentTypes } from "@/entities/document-type";
import { allSnapShots, createSnapShot } from "@/entities/snap-shot";
import type { Ticket } from "@/entities/ticket";
import { type CaseErrors, fieldError, NO_ERRORS } from "@/features/cases-core";
import { MESSAGE_PARTS } from "@/shared/lib/messages";
import { useSession } from "@/shared/lib/session";
import {
	FieldSpan,
	FileField,
	FormDialog,
	FormSection,
	MultiSelect,
	Select,
	toast,
} from "@/shared/ui";

const MAX_BYTES = 10 * 1024 * 1024;
const ACCEPT = ["application/pdf", "image/png", "image/jpeg"];

/** "New From File" (state dialog `cases-attach`): attach one file to one or more tickets of the same client. */
export function NewFromFileDialog({
	ticket,
	sameClientTickets,
	onClose,
}: {
	ticket: Ticket;
	sameClientTickets: Ticket[];
	onClose: () => void;
}) {
	const userId = useSession()?.id ?? "";
	const docTypes = useDocumentTypes();
	const [file, setFile] = useState<File | null>(null);
	const [fileError, setFileError] = useState<string | undefined>();
	const [typeId, setTypeId] = useState<string | null>(null);
	const [ids, setIds] = useState<string[]>([ticket.id]);
	const [errors, setErrors] = useState<CaseErrors>(NO_ERRORS);

	const pick = (f: File | null) => {
		if (f && (!ACCEPT.includes(f.type) || f.size > MAX_BYTES)) {
			const p = MESSAGE_PARTS.MSG_GLOBAL_E11 ?? [];
			setFileError(
				[p[0], "PDF, PNG or JPEG", p[2], "10 MB", p[4]]
					.filter(Boolean)
					.join(" "),
			);
			setFile(null);
			return;
		}
		setFileError(undefined);
		setFile(f);
	};

	const submit = () => {
		const missing = [];
		if (!file)
			missing.push({ field: "input-ticket-history-file", label: "File" });
		if (!typeId)
			missing.push({
				field: "select-ticket-history-document-type",
				label: "Document Type",
			});
		if (ids.length === 0)
			missing.push({ field: "input-ticket-history-tickets", label: "Tickets" });
		setErrors({ missing, invalid: {} });
		if (missing.length > 0 || !file) return;
		const now = new Date();
		const pad = (n: number) => String(n).padStart(2, "0");
		for (const id of ids) {
			const next =
				allSnapShots().reduce((m, s) => Math.max(m, s.FileName), 0) + 1;
			createSnapShot({
				fkTicketID: id,
				FileName: next,
				FileNameFull: file.name,
				ReportName: file.name.replace(/\.[^.]+$/, ""),
				DateCreated: `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`,
				TimeCreated: `${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`,
				ynIsPDF: file.type === "application/pdf",
				fkUserID: userId,
				fkDocumentTypeID: typeId ?? undefined,
				ynDeleted: false,
			});
		}
		toast.success("File attached");
		onClose();
	};

	return (
		<FormDialog
			errors={errors.missing}
			isOpen
			onOpenChange={(open) => {
				if (!open) onClose();
			}}
			onSubmit={submit}
			size="md"
			slug="cases-attach"
			submitLabel="Attach"
			title="New From File"
		>
			<FormSection>
				<FieldSpan span={6}>
					<FileField
						acceptedFileTypes={ACCEPT}
						data-testid="input-ticket-history-file"
						error={fileError}
						isRequired
						label="File"
						onChange={pick}
						value={file}
					/>
				</FieldSpan>
				<FieldSpan span={3}>
					<Select
						data-testid="select-ticket-history-document-type"
						isRequired
						label="Document Type"
						onChange={(k) => setTypeId(k === null ? null : String(k))}
						options={docTypes
							.filter((d) => d.ynIsActive && !d.ynDeleted)
							.map((d) => ({ id: d.id, label: d.DocumentType }))}
						value={typeId}
						{...fieldError(errors, "select-ticket-history-document-type")}
					/>
				</FieldSpan>
				<FieldSpan span={3}>
					<MultiSelect
						data-testid="input-ticket-history-tickets"
						label="Tickets"
						onChange={(keys) =>
							setIds([...(keys as Iterable<unknown>)].map(String))
						}
						options={sameClientTickets.map((t) => ({ id: t.id, label: t.POT }))}
						value={ids}
						{...fieldError(errors, "input-ticket-history-tickets")}
					/>
				</FieldSpan>
			</FormSection>
		</FormDialog>
	);
}
