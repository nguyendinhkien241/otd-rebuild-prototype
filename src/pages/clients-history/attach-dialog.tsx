"use client";

import { parseDate, parseTime } from "@internationalized/date";
import { useState } from "react";
import { logAudit } from "@/entities/audit-entry";
import { createClientDocuments } from "@/entities/client-documents";
import { useDocumentTypes } from "@/entities/document-type";
import { nowStamp } from "@/features/clients-core";
import { localDate } from "@/shared/lib/format";
import { MESSAGE_PARTS } from "@/shared/lib/messages";
import { useSession } from "@/shared/lib/session";
import {
	DatePicker,
	type FieldErrorRef,
	FieldSpan,
	FileField,
	FormDialog,
	FormSection,
	Select,
	TextField,
	TimeField,
	toast,
} from "@/shared/ui";

const TYPES = ["application/pdf", "image/png", "image/jpeg"];
const MAX_BYTES = 10 * 1024 * 1024;

/** MSG_GLOBAL_E11 with its two blanks filled: the allowed kinds and the size limit. */
function tooBigOrWrongKind(): string {
	const parts = MESSAGE_PARTS.MSG_GLOBAL_E11 ?? [];
	const fills = ["PDF, PNG or JPEG", "10 MB"];
	let i = 0;
	return parts.map((p) => p ?? fills[i++]).join(" ");
}

const hhmm = (d: Date) =>
	`${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;

/** Keeps the 75-character limit of FileNameFull and the extension. */
function shortName(name: string): string {
	if (name.length <= 75) return name;
	const dot = name.lastIndexOf(".");
	const ext = dot > 0 ? name.slice(dot) : "";
	return name.slice(0, 75 - ext.length) + ext;
}

/** Body of the attach box; mounted on open so each attach starts clean. */
function AttachForm({
	clientId,
	clientName,
	onClose,
}: {
	clientId: string;
	clientName: string;
	onClose: () => void;
}) {
	const session = useSession();
	const types = useDocumentTypes().filter((t) => t.ynIsActive && !t.ynDeleted);
	const [file, setFile] = useState<File | null>(null);
	const [fileError, setFileError] = useState<string>();
	const [typeId, setTypeId] = useState("");
	const [name, setName] = useState("");
	const [date, setDate] = useState(localDate());
	const [time, setTime] = useState(hhmm(new Date()));
	const [errors, setErrors] = useState<FieldErrorRef[]>([]);

	const type = types.find((t) => t.id === typeId);
	const isOther = type?.SystemCode === "other";

	const submit = () => {
		const out: FieldErrorRef[] = [];
		if (!file) out.push({ field: "input-clients-attach-file", label: "File" });
		if (!typeId)
			out.push({
				field: "select-clients-attach-type",
				label: "Document Type",
			});
		if (isOther && name.trim() === "")
			out.push({
				field: "input-clients-attach-name",
				label: "Document Name",
			});
		if (!date)
			out.push({ field: "input-clients-attach-date", label: "Date Created" });
		if (!time)
			out.push({ field: "input-clients-attach-time", label: "Time Created" });
		setErrors(out);
		if (out.length > 0 || fileError || !file || !type) return;
		const created = createClientDocuments({
			fkClientID: clientId,
			fkDocumentTypeID: type.id,
			ReportName: isOther ? name.trim() : type.DocumentType,
			FileName: file.name,
			FileNameFull: shortName(file.name),
			DateCreated: date,
			TimeCreated: time,
			fkUploadedByUserID: session?.id ?? "",
			DateTimeUploaded: nowStamp(),
			ynDeleted: false,
		});
		logAudit({
			entity: "ClientDocuments",
			recordId: created.id,
			action: "Created",
			userId: session?.id ?? "",
		});
		toast.success("Document attached");
		onClose();
	};

	return (
		<FormDialog
			errors={errors}
			isOpen
			onOpenChange={(open) => {
				if (!open) onClose();
			}}
			onSubmit={submit}
			size="md"
			slug="clients-attach"
			submitLabel="Attach"
			title={`Attach Document from File: ${clientName}`}
		>
			<FormSection>
				<FieldSpan span={6}>
					<FileField
						acceptedFileTypes={TYPES}
						data-testid="input-clients-attach-file"
						error={fileError}
						isRequired
						label="File"
						onChange={(f) => {
							if (f && (!TYPES.includes(f.type) || f.size > MAX_BYTES)) {
								setFile(null);
								setFileError(tooBigOrWrongKind());
								return;
							}
							setFile(f);
							setFileError(undefined);
						}}
						value={file}
					/>
				</FieldSpan>
				<FieldSpan span={3}>
					<Select
						data-testid="select-clients-attach-type"
						isRequired
						label="Document Type"
						onSelectionChange={(k) => setTypeId(String(k))}
						options={types.map((t) => ({ id: t.id, label: t.DocumentType }))}
						selectedKey={typeId || null}
					/>
				</FieldSpan>
				{isOther ? (
					<FieldSpan span={3}>
						<TextField
							data-testid="input-clients-attach-name"
							isRequired
							label="Document Name"
							maxLength={50}
							onChange={setName}
							value={name}
						/>
					</FieldSpan>
				) : null}
				<FieldSpan span={3}>
					<DatePicker
						data-testid="input-clients-attach-date"
						isRequired
						label="Date Created"
						onChange={(d) => setDate(d ? d.toString() : "")}
						value={date ? parseDate(date) : null}
					/>
				</FieldSpan>
				<FieldSpan span={3}>
					<TimeField
						data-testid="input-clients-attach-time"
						isRequired
						label="Time Created"
						onChange={(t) => setTime(t ? t.toString().slice(0, 5) : "")}
						value={time ? parseTime(time) : null}
					/>
				</FieldSpan>
			</FormSection>
		</FormDialog>
	);
}

/** Attach box of the history page (opened by state, not by URL). */
export function AttachDialog({
	clientId,
	clientName,
	isOpen,
	onClose,
}: {
	clientId: string;
	clientName: string;
	isOpen: boolean;
	onClose: () => void;
}) {
	if (!isOpen) return null;
	return (
		<AttachForm clientId={clientId} clientName={clientName} onClose={onClose} />
	);
}
