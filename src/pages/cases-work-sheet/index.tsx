"use client";

import { useParams } from "next/navigation";
import { useState } from "react";
import { logAudit } from "@/entities/audit-entry";
import { updateCase, useCases } from "@/entities/case";
import { useCosts } from "@/entities/cost";
import { updateTicket } from "@/entities/ticket";
import { useTicketBillables } from "@/entities/ticket-billable";
import {
	caseHref,
	issuePaper,
	useCaseLookups,
	useCaseMoneyMap,
	useCaseTickets,
} from "@/features/cases-core";
import { formatMoney } from "@/shared/lib/format";
import { useSession } from "@/shared/lib/session";
import { ticketPaid } from "@/shared/lib/ticket-money";
import {
	Badge,
	Button,
	Checkbox,
	DataField,
	Dialog,
	DialogBody,
	DialogFooter,
	EmptyState,
	FieldSpan,
	FormSection,
	PageBody,
	PageHeader,
	ReadOnlyField,
	Select,
	TextField,
	toast,
} from "@/shared/ui";

/** `/cases/[id]/work-sheet` (SCR-CASE-08): the Client Work Sheet of one ticket, to preview and print. */
export default function CasesWorkSheetPage() {
	const id = useParams<{ id: string }>()?.id;
	const session = useSession();
	const kase = useCases().find((c) => c.id === id && !c.ynDeleted);
	const tickets = useCaseTickets(id);
	const money = useCaseMoneyMap().get(id ?? "");
	const fees = useTicketBillables();
	const costs = useCosts();
	const lookups = useCaseLookups();

	const [ticketId, setTicketId] = useState<string | null>(null);
	const [instructions, setInstructions] = useState<string | null>(null);
	const [notes, setNotes] = useState<string | null>(null);
	const [facts, setFacts] = useState<string | null>(null);
	const [update, setUpdate] = useState(false);
	const [previewing, setPreviewing] = useState(false);
	const [missing, setMissing] = useState(false);

	if (!kase)
		return (
			<PageBody data-testid="page-cases-work-sheet">
				<PageHeader
					breadcrumbs={[{ label: "Cases", href: "/cases" }]}
					title="Client Work Sheet"
				/>
				<EmptyState
					data-testid="cases-work-sheet-unavailable"
					title="This case is not available."
				/>
			</PageBody>
		);

	const ticket = tickets.find((t) => t.id === ticketId);
	const paid = tickets.reduce(
		(sum, t) =>
			sum +
			ticketPaid(
				fees.filter((l) => l.fkTicketID === t.id),
				costs.filter((c) => c.fkTicketID === t.id),
			),
		0,
	);
	const instructionsText = instructions ?? kase.SpecialInstructions ?? "";
	const factsText = facts ?? kase.FactsOfCase ?? "";
	const notesText = notes ?? ticket?.Notes ?? "";
	const noTicket = !ticket;

	const pickTicket = (k: string | null) => {
		setTicketId(k);
		setNotes(null);
		setMissing(false);
	};

	const print = () => {
		if (!ticket) {
			setMissing(true);
			return;
		}
		const userId = session?.id ?? "";
		issuePaper({
			ticketId: ticket.id,
			reportName: "Client Work Sheet",
			reportCode: "client-work-sheet",
			userId,
			userName: session?.name ?? "",
			log: false,
		});
		if (update) {
			if (instructionsText !== (kase.SpecialInstructions ?? "")) {
				updateCase(kase.id, {
					SpecialInstructions: instructionsText || undefined,
				});
				logAudit({
					entity: "Case",
					recordId: kase.id,
					action: "Updated",
					field: "SpecialInstructions",
					oldValue: kase.SpecialInstructions,
					newValue: instructionsText,
					userId,
				});
			}
			if (factsText !== (kase.FactsOfCase ?? "")) {
				updateCase(kase.id, { FactsOfCase: factsText || undefined });
				logAudit({
					entity: "Case",
					recordId: kase.id,
					action: "Updated",
					field: "FactsOfCase",
					oldValue: kase.FactsOfCase,
					newValue: factsText,
					userId,
				});
			}
			if (notesText !== (ticket.Notes ?? "")) {
				updateTicket(ticket.id, { Notes: notesText || undefined });
				logAudit({
					entity: "Ticket",
					recordId: ticket.id,
					action: "Updated",
					field: "Notes",
					oldValue: ticket.Notes,
					newValue: notesText,
					userId,
				});
			}
		}
		toast.success("PDF ready");
	};

	return (
		<PageBody data-testid="page-cases-work-sheet">
			<PageHeader
				breadcrumbs={[
					{ label: "Cases", href: "/cases" },
					{ label: String(kase.FileNumber), href: caseHref(kase.id) },
					{ label: "Work Sheet" },
				]}
				primary={
					<Button
						data-testid="cases-work-sheet-btn-print"
						disabledReason={noTicket ? "Select a ticket first." : undefined}
						isDisabled={noTicket}
						onPress={print}
						variant="primary"
					>
						Print
					</Button>
				}
				secondary={[
					<Button
						data-testid="cases-work-sheet-btn-preview"
						disabledReason={noTicket ? "Select a ticket first." : undefined}
						isDisabled={noTicket}
						key="preview"
						onPress={() => setPreviewing(true)}
						variant="secondary"
					>
						Preview
					</Button>,
				]}
				title="Client Work Sheet"
			/>
			{tickets.length === 0 ? (
				<EmptyState
					data-testid="cases-work-sheet-empty"
					title="No tickets on this case."
				/>
			) : (
				<form noValidate onSubmit={(e) => e.preventDefault()}>
					<FormSection title="Work sheet">
						<FieldSpan span={3}>
							<Select
								data-testid="select-work-sheet-ticket"
								isRequired
								label="Ticket"
								onChange={(k) => pickTicket(k === null ? null : String(k))}
								options={tickets.map((t) => ({ id: t.id, label: t.POT }))}
								value={ticketId}
								{...(missing
									? { isInvalid: true, error: "Select a ticket." }
									: {})}
							/>
						</FieldSpan>
						<FieldSpan span={3}>
							<div data-testid="input-work-sheet-fee-total">
								<ReadOnlyField label="Fee/Total">
									{formatMoney(kase.FeeTotal)}
								</ReadOnlyField>
							</div>
						</FieldSpan>
						<FieldSpan span={3}>
							<div data-testid="input-work-sheet-payments">
								<ReadOnlyField label="Payments to date">
									<span className="flex items-center gap-3">
										<span className="tabular-nums">{formatMoney(paid)}</span>
										<Badge>Case total</Badge>
									</span>
								</ReadOnlyField>
							</div>
						</FieldSpan>
						<FieldSpan span={3}>
							<div data-testid="input-work-sheet-balance-due">
								<ReadOnlyField label="Total Balance Due">
									<span className="flex items-center gap-3">
										<span className="tabular-nums">
											{formatMoney(money?.owing ?? 0)}
										</span>
										<Badge>Case total</Badge>
										{money?.beforeCap ? (
											<Badge tone="warning">Not yet capped</Badge>
										) : null}
									</span>
								</ReadOnlyField>
							</div>
						</FieldSpan>
						<FieldSpan span={6}>
							<TextField
								data-testid="input-work-sheet-instructions"
								label="Client Instructions"
								multiline
								onChange={setInstructions}
								value={instructionsText}
							/>
						</FieldSpan>
						<FieldSpan span={6}>
							<TextField
								data-testid="input-work-sheet-notes"
								label="In-Office Notes"
								multiline
								onChange={setNotes}
								value={notesText}
							/>
						</FieldSpan>
						<FieldSpan span={6}>
							<TextField
								data-testid="input-work-sheet-facts"
								label="Facts of the Case"
								multiline
								onChange={setFacts}
								value={factsText}
							/>
						</FieldSpan>
						<FieldSpan span={6}>
							<Checkbox
								data-testid="input-work-sheet-update-records"
								isSelected={update}
								onChange={setUpdate}
							>
								Update ticket records with information changed on this form
							</Checkbox>
						</FieldSpan>
					</FormSection>
				</form>
			)}
			<Dialog
				data-testid="dlg-cases-work-sheet-preview"
				isOpen={previewing && Boolean(ticket)}
				onOpenChange={setPreviewing}
				size="lg"
				slug="cases-work-sheet-preview"
				title="Work Sheet Preview"
			>
				<DialogBody slug="cases-work-sheet-preview">
					<dl className="grid grid-cols-2 gap-x-6 gap-y-4">
						<DataField label="File #">{kase.FileNumber}</DataField>
						<DataField label="Client">
							{
								lookups.clientOptions.find((c) => c.id === kase.fkClientID)
									?.label
							}
						</DataField>
						<DataField label="Ticket">{ticket?.POT}</DataField>
						<DataField label="Court">
							{lookups.courtName(kase.fkCourtID)}
						</DataField>
						<DataField label="Fee/Total">
							{formatMoney(kase.FeeTotal)}
						</DataField>
						<DataField label="Payments to date">{formatMoney(paid)}</DataField>
						<DataField label="Total Balance Due">
							{formatMoney(money?.owing ?? 0)}
						</DataField>
						<DataField label="Client Instructions" span={2}>
							<span className="whitespace-pre-line">{instructionsText}</span>
						</DataField>
						<DataField label="In-Office Notes" span={2}>
							<span className="whitespace-pre-line">{notesText}</span>
						</DataField>
						<DataField label="Facts of the Case" span={2}>
							<span className="whitespace-pre-line">{factsText}</span>
						</DataField>
					</dl>
				</DialogBody>
				<DialogFooter>
					<Button
						data-testid="cases-work-sheet-preview-btn-close"
						onPress={() => setPreviewing(false)}
						variant="secondary"
					>
						Close
					</Button>
				</DialogFooter>
			</Dialog>
		</PageBody>
	);
}
