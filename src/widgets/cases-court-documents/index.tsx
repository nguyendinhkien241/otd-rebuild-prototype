"use client";

import { useState } from "react";
import { logAudit } from "@/entities/audit-entry";
import type { Case } from "@/entities/case";
import { useSnapShots } from "@/entities/snap-shot";
import { updateTicket } from "@/entities/ticket";
import {
	type CaseErrors,
	fieldError,
	issuePaper,
	NO_ERRORS,
	type Prompt,
	partFromPot,
	reportCode,
	useCaseTickets,
	usePromptQueue,
} from "@/features/cases-core";
import { msg } from "@/shared/lib/messages";
import { useSession } from "@/shared/lib/session";
import { useDialogParam } from "@/shared/lib/use-dialog-param";
import {
	Button,
	ConfirmDialog,
	Dialog,
	DialogBody,
	DialogFooter,
	EmptyState,
	FieldSpan,
	FormDialog,
	FormSection,
	Radio,
	RadioGroup,
	Select,
	TextField,
	toast,
} from "@/shared/ui";

const SLUG = "cases-court-documents";

const DOCUMENT_TYPES = [
	"NIA (Notice of Intention to Appear)",
	"Replace Missing Offence Notice",
	"First Attendance Request",
	"Notice of Motion",
	"Motion to Extend",
	"Reopening",
	"Notice of Appeal",
	"Appeal Extension of Time",
	"Extend Fine",
	"Notice of Appeal (Ministry of Transportation)",
	"11B Waiver",
	"Affidavit",
	"Interpreter Request",
	"Interpreter Cancellation",
];
const REPLACE = "Replace Missing Offence Notice";
const VARIANT_TYPES = [
	"NIA (Notice of Intention to Appear)",
	"First Attendance Request",
];
const INTERPRETER_TYPES = ["Interpreter Request", "Interpreter Cancellation"];
const OTHER_PARTS = ["quebec", "usa", "criminal", "other"];
const VARIANTS = ["Standard", "Toronto", "York"];

const opt = (labels: string[]) => labels.map((l) => ({ id: l, label: l }));

function DocumentsForm({
	caseRow,
	ask,
	onClose,
}: {
	caseRow: Case;
	ask: (p: Prompt[]) => void;
	onClose: () => void;
}) {
	const session = useSession();
	const tickets = useCaseTickets(caseRow.id);
	const snapshots = useSnapShots();
	const [type, setType] = useState<string | null>(null);
	const [ticketId, setTicketId] = useState<string | null>(null);
	const [form, setForm] = useState<string | null>(
		caseRow.FilingForm === "form-3" || caseRow.FilingForm === "form-4"
			? caseRow.FilingForm
			: null,
	);
	const [km, setKm] = useState("");
	const [contact, setContact] = useState("");
	const [variant, setVariant] = useState<string | null>("Standard");
	const [part, setPart] = useState<string | null>(null);
	const [errors, setErrors] = useState<CaseErrors>(NO_ERRORS);
	const [confirmCancel, setConfirmCancel] = useState(false);

	const ticket = tickets.find((t) => t.id === ticketId);
	const showForm = type === REPLACE;
	const showVariant = type !== null && VARIANT_TYPES.includes(type);
	const showPart =
		type !== null &&
		INTERPRETER_TYPES.includes(type) &&
		ticket !== undefined &&
		OTHER_PARTS.includes(ticket.TicketPart);

	const pickTicket = (id: string | null) => {
		setTicketId(id);
		const t = tickets.find((x) => x.id === id);
		if (t) setPart(partFromPot(t.POT) === "part1" ? "part-1" : "part-3");
	};

	const generate = () => {
		if (!ticket || !type) return;
		issuePaper({
			ticketId: ticket.id,
			reportName: type,
			reportCode: reportCode(type),
			userId: session?.id ?? "",
			userName: session?.name ?? "",
		});
		toast.success("PDF ready");
		onClose();
		if (type === "Notice of Appeal" && ticket.TicketPart !== "appeal")
			ask([
				{
					id: "cases-court-documents-appeal",
					title: "Ticket Part",
					message: msg("MSG_CASE_C13"),
					confirmLabel: "Set to Appeal",
					onConfirm: () => {
						updateTicket(ticket.id, { TicketPart: "appeal" });
						logAudit({
							entity: "Ticket",
							recordId: ticket.id,
							action: "Updated",
							field: "TicketPart",
							oldValue: ticket.TicketPart,
							newValue: "appeal",
							userId: session?.id ?? "",
						});
					},
				},
			]);
	};

	const submit = () => {
		const missing = [];
		const invalid: Record<string, string> = {};
		if (!type)
			missing.push({
				field: "select-court-documents-type",
				label: "Document Type",
			});
		if (!ticketId) {
			missing.push({ field: "select-court-documents-ticket", label: "Ticket" });
			invalid["select-court-documents-ticket"] = msg("MSG_GLOBAL_E18");
		}
		if (showForm && !form)
			missing.push({
				field: "input-court-documents-form",
				label: "Form to use",
			});
		if (showVariant && !variant)
			missing.push({
				field: "select-court-documents-variant",
				label: "Template Variant",
			});
		if (showPart && !part)
			missing.push({
				field: "input-court-documents-effective-part",
				label: "Effective Part",
			});
		setErrors({ missing, invalid });
		if (missing.length > 0) return;
		if (
			type === "Interpreter Cancellation" &&
			!snapshots.some(
				(s) =>
					!s.ynDeleted &&
					s.fkTicketID === ticketId &&
					s.ReportCode === "interpreter-request",
			)
		) {
			setConfirmCancel(true);
			return;
		}
		generate();
	};

	return (
		<>
			<FormDialog
				errors={errors.missing}
				isOpen
				onOpenChange={(open) => {
					if (!open) onClose();
				}}
				onSubmit={submit}
				size="md"
				slug={SLUG}
				submitLabel="Generate"
				title={`Court Documents: Case ${caseRow.FileNumber}`}
			>
				<FormSection>
					<FieldSpan span={3}>
						<Select
							data-testid="select-court-documents-type"
							isRequired
							label="Document Type"
							onChange={(k) => setType(k === null ? null : String(k))}
							options={opt(DOCUMENT_TYPES)}
							value={type}
							{...fieldError(errors, "select-court-documents-type")}
						/>
					</FieldSpan>
					<FieldSpan span={3}>
						<Select
							data-testid="select-court-documents-ticket"
							isRequired
							label="Ticket"
							onChange={(k) => pickTicket(k === null ? null : String(k))}
							options={tickets.map((t) => ({ id: t.id, label: t.POT }))}
							value={ticketId}
							{...fieldError(errors, "select-court-documents-ticket")}
						/>
					</FieldSpan>
					<FieldSpan span={3}>
						<RadioGroup
							data-testid="input-court-documents-form"
							description={
								showForm ? undefined : "Only for Replace Missing Offence Notice"
							}
							isDisabled={!showForm}
							isRequired={showForm}
							label="Form to use"
							onChange={setForm}
							value={form ?? ""}
						>
							<Radio
								data-testid="input-court-documents-form-form-3"
								value="form-3"
							>
								Form 3
							</Radio>
							<Radio
								data-testid="input-court-documents-form-form-4"
								value="form-4"
							>
								Form 4
							</Radio>
						</RadioGroup>
					</FieldSpan>
					<FieldSpan span={3}>
						<TextField
							data-testid="input-court-documents-km"
							description={showForm ? undefined : "Only for Form 3 or Form 4"}
							isDisabled={!(showForm && form)}
							label="I live more than … km from Court"
							onChange={setKm}
							value={km}
						/>
					</FieldSpan>
					<FieldSpan span={3}>
						<TextField
							data-testid="input-court-documents-contact-method"
							description={showForm ? undefined : "Only for Form 3 or Form 4"}
							isDisabled={!(showForm && form)}
							label="Method of contact"
							onChange={setContact}
							value={contact}
						/>
					</FieldSpan>
					<FieldSpan span={3}>
						<Select
							data-testid="select-court-documents-variant"
							description={
								showVariant
									? undefined
									: "Only for NIA and First Attendance Request"
							}
							isDisabled={!showVariant}
							isRequired={showVariant}
							label="Template Variant"
							onChange={(k) => setVariant(k === null ? null : String(k))}
							options={opt(VARIANTS)}
							value={variant}
						/>
					</FieldSpan>
					<FieldSpan span={3}>
						<RadioGroup
							data-testid="input-court-documents-effective-part"
							description={
								showPart
									? undefined
									: "Only for interpreter letters on Quebec, USA, Criminal or Other tickets"
							}
							isDisabled={!showPart}
							isRequired={showPart}
							label="Effective Part"
							onChange={setPart}
							value={part ?? ""}
						>
							<Radio
								data-testid="input-court-documents-effective-part-part-1"
								value="part-1"
							>
								Part I
							</Radio>
							<Radio
								data-testid="input-court-documents-effective-part-part-3"
								value="part-3"
							>
								Part III
							</Radio>
						</RadioGroup>
					</FieldSpan>
				</FormSection>
			</FormDialog>
			<ConfirmDialog
				confirmLabel="Generate anyway"
				data-testid="dlg-cases-court-documents-interpreter"
				isOpen={confirmCancel}
				message={msg("MSG_CASE_W07")}
				onConfirm={generate}
				onOpenChange={setConfirmCancel}
				title={`Interpreter Cancellation: Case ${caseRow.FileNumber}`}
			/>
		</>
	);
}

/** Court Documents (SCR-CASE-09): generate a paper for the court for one ticket (the PDF is a stand-in) and record
 *  it in the ticket's document log. */
export function CasesCourtDocumentsDialog({ caseRow }: { caseRow: Case }) {
	const dialog = useDialogParam(SLUG);
	const tickets = useCaseTickets(caseRow.id);
	const queue = usePromptQueue();
	return (
		<>
			{dialog.isOpen && tickets.length === 0 ? (
				<Dialog
					data-testid="dlg-cases-court-documents"
					isOpen
					onOpenChange={dialog.onOpenChange}
					size="md"
					slug={SLUG}
					title={`Court Documents: Case ${caseRow.FileNumber}`}
				>
					<DialogBody slug={SLUG}>
						<EmptyState
							data-testid="cases-court-documents-empty"
							title="No tickets on this case."
						/>
					</DialogBody>
					<DialogFooter>
						<Button
							data-testid="cases-court-documents-btn-cancel"
							onPress={dialog.close}
							variant="secondary"
						>
							Cancel
						</Button>
					</DialogFooter>
				</Dialog>
			) : null}
			{dialog.isOpen && tickets.length > 0 ? (
				<DocumentsForm
					ask={queue.ask}
					caseRow={caseRow}
					onClose={dialog.close}
				/>
			) : null}
			{queue.node}
		</>
	);
}
