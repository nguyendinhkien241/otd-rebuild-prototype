"use client";

import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import type { Case } from "@/entities/case";
import type { Disclosure } from "@/entities/disclosure";
import {
	activeLines,
	BulletList,
	CancelRequestDialog,
	CannotSendDialog,
	CheckDialog,
	type DisclosureData,
	diffSincePdf,
	eligibleTickets,
	faxText,
	generatePdf,
	itemLabel,
	latestPdf,
	missingForPdf,
	nameOf,
	otherRequests,
	partOfficeDiffs,
	pdfUpToDate,
	prefillFax,
	RequestStatusBadge,
	SendDialog,
	saveRequest,
	sendBlockers,
	typeLabel,
} from "@/features/disclosure-flow";
import { formatDate } from "@/shared/lib/format";
import { msg } from "@/shared/lib/messages";
import { useSession } from "@/shared/lib/session";
import { useDialogParam } from "@/shared/lib/use-dialog-param";
import {
	Banner,
	Button,
	DataTable,
	EmptyState,
	type FieldErrorRef,
	FieldSpan,
	FormPage,
	FormSection,
	focusField,
	type Key,
	Link,
	Mono,
	ReadOnlyField,
	ReasonDialog,
	Select,
	type Selection,
	SummaryStrip,
	TextField,
	toast,
} from "@/shared/ui";
import { MissingItemsDialog } from "./missing-items-dialog";
import { buildTicketRow, PdfTable, ticketColumns } from "./request-parts";

type Flow = null | "w01" | "w02" | "w02save" | "w03" | "e05" | "send";

interface Errors {
	fax?: string;
	text?: string;
	missing: string[];
}

/** SCR-DISC-01: an unsent (or new) request on one editable page: tickets, fax, missing items, PDF, send. */
export function RequestForm({
	d,
	caseId,
	additional,
	data,
}: {
	d: Disclosure | undefined;
	caseId: string;
	additional: boolean;
	data: DisclosureData;
}) {
	const router = useRouter();
	const session = useSession();
	const manage = useDialogParam("disclosure-missing-items", { clear: [] });
	const kase: Case | undefined = data.cases.find((c) => c.id === caseId);
	const client = data.clients.find(
		(c) => c.id === (d?.fkClientID ?? kase?.fkClientID),
	);
	const court = data.courts.find((c) => c.id === kase?.fkCourtID);
	const saved = useMemo(
		() => (d ? activeLines(d.id, data.lines).map((l) => l.fkTicketID) : []),
		[d, data.lines],
	);
	const eligible = useMemo(
		() =>
			eligibleTickets({
				caseId,
				additional,
				tickets: data.tickets,
				kase,
				keepIds: saved,
			}),
		[caseId, additional, data.tickets, kase, saved],
	);

	const [selected, setSelected] = useState<Set<Key>>(new Set(saved));
	const [faxValue, setFaxValue] = useState(faxText(d?.FaxArea, d?.FaxNum));
	const [faxTouched, setFaxTouched] = useState(!!d);
	const [text, setText] = useState(d?.AdditionalText ?? "");
	const [errors, setErrors] = useState<Errors>({ missing: [] });
	const [noTickets, setNoTickets] = useState(false);
	const [flow, setFlow] = useState<Flow>(null);
	const [askRemoval, setAskRemoval] = useState(false);
	const [cancelling, setCancelling] = useState(false);

	const order = [...selected].map(String);
	const orderedTickets = order
		.map((id) => data.tickets.find((t) => t.id === id))
		.filter((t): t is NonNullable<typeof t> => !!t);
	const first = orderedTickets[0];
	const shownFax = faxTouched ? faxValue : prefillFax(first, court);
	const dirty =
		!!d &&
		(order.join("|") !== saved.join("|") ||
			shownFax !== faxText(d.FaxArea, d.FaxNum) ||
			text.trim() !== (d.AdditionalText ?? ""));

	const rows = useMemo(
		() =>
			eligible.map((t) =>
				buildTicketRow(t, kase, d, data, { anyRequest: true }),
			),
		[eligible, kase, d, data],
	);

	const itemOptions = data.items
		.filter((i) => i.ynActive && !i.ynDeleted)
		.map((i) => ({ id: i.id, label: itemLabel(i) }));

	const onSelection = (keys: Selection) => {
		setNoTickets(false);
		setSelected(
			keys === "all" ? new Set<Key>(eligible.map((t) => t.id)) : new Set(keys),
		);
	};

	/** BR-DISC-03: tickets newly added by this save that already sit on another request of the same kind. */
	const saveClash = () =>
		orderedTickets
			.filter((t) => !saved.includes(t.id))
			.flatMap((t) =>
				otherRequests({ ticket: t, additional, excludeId: d?.id, data }),
			)
			.map((o) => `${o.pot}: ${o.status}`);

	const chooseItem = (key: Key | null) => {
		const item = data.items.find((i) => i.id === key);
		if (!item) return;
		if (!text.includes(item.Description))
			setText(
				text.trim()
					? `${text.trimEnd()}\n${item.Description}`
					: item.Description,
			);
	};

	const persist = (reason?: string) => {
		if (!session) return undefined;
		const id = saveRequest({
			id: d?.id,
			clientId: client?.id ?? "",
			caseId,
			additional,
			faxText: shownFax,
			additionalText: text,
			ticketIds: order,
			cancelReason: reason,
			userId: session.id,
		});
		toast.success("Request saved");
		if (!d) router.replace(`/disclosure/${id}`);
		return id;
	};

	const continueSave = () => {
		if (d && saved.some((id) => !order.includes(id))) {
			setAskRemoval(true);
			return;
		}
		persist();
	};

	const save = () => {
		if (order.length === 0) {
			setNoTickets(true);
			reveal("banner-disclosure-request-tickets");
			return;
		}
		if (saveClash().length > 0) {
			setFlow("w02save");
			return;
		}
		continueSave();
	};

	/** Bring the first thing that needs attention into view once it has rendered. */
	const reveal = (testId: string) =>
		requestAnimationFrame(() =>
			requestAnimationFrame(() => focusField(testId)),
		);

	const cancel = () => {
		if (!d) router.push(`/disclosure/cases/${caseId}`);
		else if (typeof window !== "undefined" && window.history.length > 1)
			router.back();
		else router.push("/disclosure");
	};

	const startGenerate = () => {
		if (!d) return;
		const next: Errors = { missing: [] };
		if (!d.FaxArea || !d.FaxNum) next.fax = msg("MSG_DISC_E02");
		if (additional && !(d.AdditionalText ?? "").trim())
			next.text = msg("MSG_DISC_E11");
		next.missing = missingForPdf({
			kase,
			tickets: orderedTickets,
			officer: data.officers.find((o) => o.id === kase?.fkOfficerID),
			settings: data.settings,
		});
		setErrors(next);
		if (next.fax || next.text || next.missing.length > 0) {
			reveal(
				next.fax
					? "input-disclosure-request-fax"
					: next.text
						? "input-disclosure-request-additional-text"
						: "banner-disclosure-request-missing",
			);
			return;
		}
		if (partOfficeDiffs(orderedTickets, data.offices).length > 0) {
			setFlow("w01");
			return;
		}
		finishGenerate();
	};

	const finishGenerate = () => {
		if (!d || !session) return;
		generatePdf(d, session.id);
		toast.success("PDF generated");
	};

	const startMarkSent = () => {
		if (!d) return;
		if (!pdfUpToDate(d, data.pdfs)) {
			toast.error(msg("MSG_DISC_E04"));
			return;
		}
		if (
			sendBlockers({ d, tickets: orderedTickets, kase, pdfs: data.pdfs })
				.length > 0
		) {
			setFlow("e05");
			return;
		}
		afterE05();
	};

	const w02Items = () =>
		orderedTickets
			.flatMap((t) =>
				otherRequests({ ticket: t, additional, excludeId: d?.id, data }),
			)
			.map((o) => `${o.pot}: ${o.status}`);

	const afterE05 = () => {
		if (w02Items().length > 0) setFlow("w02");
		else afterW02();
	};
	const afterW02 = () => {
		if (!d) return;
		const diff = diffSincePdf({
			disclosureId: d.id,
			tickets: orderedTickets,
			kase,
			pdfs: data.pdfs,
			pdfTickets: data.pdfTickets,
		});
		setFlow(diff.length > 0 ? "w03" : "send");
	};

	const flowIs = (f: Flow) => flow === f;
	const closeFlow = (f: Flow) => (o: boolean) => {
		if (!o) setFlow((cur) => (cur === f ? null : cur));
	};

	const fieldErrors: FieldErrorRef[] = [];
	if (errors.fax)
		fieldErrors.push({
			field: "input-disclosure-request-fax",
			label: "Confirm Fax #",
		});
	if (errors.text)
		fieldErrors.push({
			field: "input-disclosure-request-additional-text",
			label: "Items requested",
		});

	const pdfLatest = d ? latestPdf(d.id, data.pdfs) : undefined;
	const pdfState = !d
		? "None"
		: !pdfLatest
			? "None"
			: pdfUpToDate(d, data.pdfs)
				? "Up to date"
				: "Out of date";
	const clientName = nameOf(client);
	const blockerList = d
		? sendBlockers({ d, tickets: orderedTickets, kase, pdfs: data.pdfs })
		: [];
	const removed = d ? saved.filter((id) => !order.includes(id)) : [];

	const genReason = !d ? "Save the request first." : "Save your changes first.";

	return (
		<>
			<FormPage
				before={
					<div className="flex max-w-5xl flex-col gap-6">
						{noTickets ? (
							<Banner
								data-testid="banner-disclosure-request-tickets"
								tabIndex={-1}
								tone="danger"
							>
								{msg("MSG_GLOBAL_E18")}
							</Banner>
						) : null}
						{errors.missing.length > 0 ? (
							<Banner
								data-testid="banner-disclosure-request-missing"
								tabIndex={-1}
								title={msg("MSG_GLOBAL_E13")}
								tone="danger"
							>
								<BulletList items={errors.missing} />
							</Banner>
						) : null}
						{d ? (
							<SummaryStrip
								data-testid="pnl-disclosure-request-summary"
								items={[
									{
										id: "type",
										label: "Type",
										value: additional ? "Additional" : "Full",
									},
									{
										id: "tickets",
										label: "Tickets",
										value: String(order.length),
									},
									{
										id: "date-sent",
										label: "Date Sent",
										value: d?.DateRequested
											? formatDate(d.DateRequested)
											: "Not sent",
									},
									{
										id: "pdf",
										label: "PDF",
										value: pdfState,
										tone: pdfState === "Out of date" ? "danger" : "default",
									},
								]}
							/>
						) : null}
					</div>
				}
				breadcrumbs={[
					{ label: "Disclosure", href: "/disclosure" },
					{ label: clientName || "New request" },
				]}
				deleteLabel="Cancel Request"
				errors={fieldErrors}
				more={[
					{
						id: "case-disclosure",
						label: "Case disclosure",
						href: `/disclosure/cases/${caseId}`,
						"data-testid": "disclosure-request-btn-case-disclosure",
					},
				]}
				onCancel={cancel}
				onDelete={d ? () => setCancelling(true) : undefined}
				onSubmit={save}
				secondary={[
					<Button
						data-testid="disclosure-request-btn-generate-pdf"
						disabledReason={!d || dirty ? genReason : undefined}
						isDisabled={!d || dirty}
						key="pdf"
						onPress={startGenerate}
						variant="secondary"
					>
						Generate PDF
					</Button>,
					<Button
						data-testid="disclosure-request-btn-mark-sent"
						disabledReason={!d || dirty ? genReason : undefined}
						isDisabled={!d || dirty}
						key="sent"
						onPress={startMarkSent}
						variant="secondary"
					>
						Mark as Sent
					</Button>,
				]}
				slug="disclosure-request"
				status={d ? <RequestStatusBadge status="Unsent" /> : null}
				title={
					additional ? "Additional Disclosure Request" : "Disclosure Request"
				}
			>
				<FormSection title="Request">
					<FieldSpan span={2}>
						<div data-testid="input-disclosure-request-client">
							<ReadOnlyField label="Client">
								{client ? (
									<Link
										data-testid="disclosure-request-link-client"
										href={`/clients/${client.id}`}
									>
										{clientName}
									</Link>
								) : null}
							</ReadOnlyField>
						</div>
					</FieldSpan>
					<FieldSpan span={2}>
						<div data-testid="input-disclosure-request-case">
							<ReadOnlyField label="Case" mono>
								{kase ? (
									<Link
										data-testid="disclosure-request-link-case"
										href={`/cases/${kase.id}`}
									>
										<Mono>{kase.FileNumber}</Mono>
									</Link>
								) : null}
							</ReadOnlyField>
						</div>
					</FieldSpan>
					<FieldSpan span={2}>
						<div data-testid="input-disclosure-request-type">
							<ReadOnlyField label="Type">
								{d ? typeLabel(d) : additional ? "Additional" : "Full"}
							</ReadOnlyField>
						</div>
					</FieldSpan>
				</FormSection>
				{additional ? (
					<FormSection title="Missing items">
						<FieldSpan span={4}>
							<Select
								data-testid="select-disclosure-request-missing-items"
								label="Missing Items"
								onSelectionChange={chooseItem}
								options={itemOptions}
								placeholder="Add an item to the request"
								selectedKey={null}
							/>
						</FieldSpan>
						<div className="col-span-2 flex items-end">
							<Button
								data-testid="disclosure-request-btn-manage-items"
								onPress={manage.open}
								variant="secondary"
							>
								Manage Items
							</Button>
						</div>
						<FieldSpan span={6}>
							<TextField
								data-testid="input-disclosure-request-additional-text"
								error={errors.text}
								label="Items requested"
								multiline
								onChange={setText}
								rows={4}
								value={text}
							/>
						</FieldSpan>
					</FormSection>
				) : null}
				<FormSection title="Tickets">
					<FieldSpan span={6}>
						<div className="mr-3" data-required="true">
							<DataTable
								aria-label="Tickets"
								columns={ticketColumns}
								data-testid="tbl-disclosure-tickets"
								dependencies={[selected]}
								empty={
									<EmptyState title="No ticket on this case can be added to a request." />
								}
								getRowId={(r) => r.id}
								onSelectionChange={onSelection}
								rowDataAttrs={(r) => ({
									"data-row": "disclosure-ticket",
									"data-pot": r.pot,
								})}
								rows={rows}
								selectedKeys={selected}
								selectionMode="multiple"
							/>
							<p className="text-caption text-fg-muted mt-2">
								The first ticket selected sets the fax number and office.
							</p>
						</div>
					</FieldSpan>
				</FormSection>
				<FormSection title="Delivery">
					<FieldSpan span={3}>
						<TextField
							data-testid="input-disclosure-request-fax"
							description="Area code and number, e.g. 416-555-0231"
							error={errors.fax}
							label="Confirm Fax #"
							onChange={(v) => {
								setFaxTouched(true);
								setFaxValue(v);
							}}
							value={shownFax}
						/>
					</FieldSpan>
				</FormSection>
				<FormSection title="PDF Documents">
					<FieldSpan span={6}>
						{d ? (
							<div className="mr-3">
								<PdfTable data={data} disclosureId={d.id} />
							</div>
						) : (
							<p className="text-body text-fg-muted">
								Save the request, then generate the PDF.
							</p>
						)}
					</FieldSpan>
				</FormSection>
			</FormPage>

			{additional ? (
				<MissingItemsDialog
					isOpen={manage.isOpen}
					onOpenChange={manage.onOpenChange}
				/>
			) : null}
			<ReasonDialog
				confirmLabel="Cancel Ticket"
				isOpen={askRemoval}
				message={msg("MSG_DISC_C06")}
				onConfirm={(reason) => {
					persist(reason);
				}}
				onOpenChange={setAskRemoval}
				slug="disclosure-cancel-ticket"
				title={`Cancel from Request: ${removed
					.map((id) => data.tickets.find((t) => t.id === id)?.POT)
					.join(", ")}`}
				tone="danger"
			/>
			<CancelRequestDialog
				disclosureId={cancelling && d ? d.id : null}
				onClose={() => setCancelling(false)}
				onDone={() => router.push("/disclosure")}
			/>
			<CheckDialog
				code="MSG_DISC_W01"
				isOpen={flowIs("w01")}
				items={partOfficeDiffs(orderedTickets, data.offices)}
				onConfirm={finishGenerate}
				onOpenChange={closeFlow("w01")}
				slug="disclosure-w01"
			/>
			<CheckDialog
				code="MSG_DISC_W02"
				isOpen={flowIs("w02") || flowIs("w02save")}
				items={flowIs("w02save") ? saveClash() : w02Items()}
				onConfirm={() => (flowIs("w02save") ? continueSave() : afterW02())}
				onOpenChange={(o) => {
					if (!o)
						setFlow((cur) => (cur === "w02" || cur === "w02save" ? null : cur));
				}}
				slug="disclosure-w02"
			/>
			<CheckDialog
				code="MSG_DISC_W03"
				isOpen={flowIs("w03")}
				items={
					d
						? diffSincePdf({
								disclosureId: d.id,
								tickets: orderedTickets,
								kase,
								pdfs: data.pdfs,
								pdfTickets: data.pdfTickets,
							})
						: []
				}
				onConfirm={() => setFlow("send")}
				onOpenChange={closeFlow("w03")}
				slug="disclosure-w03"
			/>
			<CannotSendDialog
				blockers={blockerList}
				isOpen={flowIs("e05")}
				onOpenChange={closeFlow("e05")}
			/>
			<SendDialog
				disclosureId={flowIs("send") && d ? d.id : null}
				mode="mark-sent"
				onClose={() => setFlow(null)}
			/>
		</>
	);
}
