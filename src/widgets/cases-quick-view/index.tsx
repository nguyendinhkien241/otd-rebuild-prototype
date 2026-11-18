"use client";

import { Plus } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { useCases } from "@/entities/case";
import { useClients } from "@/entities/client";
import type { Ticket } from "@/entities/ticket";
import { useTicketTypes } from "@/entities/ticket-type";
import {
	caseHref,
	clientHref,
	clientName,
	newCaseHref,
	nextCourtLabel,
	useCaseLookups,
	useCaseMoneyMap,
	useCaseTickets,
	useTicketLookups,
} from "@/features/cases-core";
import { formatDate, formatMoney } from "@/shared/lib/format";
import { useDialogParam } from "@/shared/lib/use-dialog-param";
import {
	Button,
	type Column,
	DataField,
	DataTable,
	Dialog,
	DialogBody,
	DialogFooter,
	EmptyState,
	Link,
	Mono,
} from "@/shared/ui";

const SLUG = "cases-quick-view";

function disclosureStatus(tickets: Ticket[]): string {
	if (tickets.some((t) => t.DateDisclosureReviewed))
		return "Disclosure Reviewed";
	if (tickets.some((t) => t.DateDisclosureReceived))
		return "Disclosure Received";
	if (tickets.some((t) => t.DateDisclosureRequested))
		return "Awaiting Disclosure";
	return "";
}

/** Case Quick View (SCR-CASE-12): the answer to a client's call without opening Case Details. Read only.
 *  Opened by `?dialog=cases-quick-view&case=<id>` (REQ-CASE-38). */
export function CasesQuickViewDialog() {
	const router = useRouter();
	const params = useSearchParams();
	const dialog = useDialogParam(SLUG, { clear: ["case"] });
	const cases = useCases();
	// without `?case=` the newest Case is shown, so the dialog never opens empty
	const caseId =
		params?.get("case") ??
		[...cases]
			.filter((c) => !c.ynDeleted)
			.sort((a, b) => b.FileNumber - a.FileNumber)[0]?.id;
	const clients = useClients();
	const types = useTicketTypes();
	const money = useCaseMoneyMap();
	const tickets = useCaseTickets(caseId);
	const lookups = useCaseLookups();
	const tk = useTicketLookups();

	const kase = cases.find((c) => c.id === caseId && !c.ynDeleted);
	const client = clients.find((c) => c.id === kase?.fkClientID);
	const m = caseId ? money.get(caseId) : undefined;
	const authorized = client?.CVORNumber;
	const phone = [client?.homephone, client?.Cell].filter(Boolean).join(", ");
	const disclosure = disclosureStatus(tickets);
	const type = kase ? nextCourtLabel(kase, types) : "";

	const columns: Column<Ticket>[] = [
		{
			id: "section",
			name: "Offence Section",
			width: 190,
			render: (t) =>
				[tk.sectionNumber(t), tk.sectionShortForm(t)].filter(Boolean).join(" "),
		},
		{
			id: "wording",
			name: "Offence Wording",
			wrap: true,
			render: (t) => [tk.wording(t), tk.speed(t)].filter(Boolean).join(", "),
		},
		{
			id: "disposition",
			name: "Disposition",
			width: 130,
			render: tk.disposition,
		},
	];

	return (
		<Dialog
			data-testid="dlg-cases-quick-view"
			isOpen={dialog.isOpen}
			onOpenChange={dialog.onOpenChange}
			size="lg"
			slug={SLUG}
			title="Case Quick View"
		>
			<DialogBody slug={SLUG}>
				{kase ? (
					<>
						<div className="mb-5 flex flex-col gap-1">
							<div className="text-heading font-semibold">
								<Link
									data-testid="cases-quick-view-link-client"
									href={clientHref(kase.fkClientID)}
								>
									{clientName(client)}
								</Link>
							</div>
							{authorized ? (
								<div className="text-body text-fg-2">
									Authorized Person: {authorized}
								</div>
							) : null}
						</div>
						<dl className="grid grid-cols-2 gap-x-6 gap-y-4">
							<div data-testid="pnl-cases-quick-view-phone">
								<DataField label="Phone">{phone}</DataField>
							</div>
							<div data-testid="pnl-cases-quick-view-file-number">
								<DataField label="File #">
									<Mono>{kase.FileNumber}</Mono>
								</DataField>
							</div>
							<DataField label="Status">
								{kase.Status === "Open" ? "ACTIVE" : "CLOSED"}
							</DataField>
							<DataField label="Interviewer">
								{lookups.userName(kase.fkInterviewerID)}
							</DataField>
							<DataField label="Court">
								{lookups.courtName(kase.fkCourtID)}
							</DataField>
							<DataField label="Offence Date">
								{formatDate(kase.TicketDate)}
							</DataField>
							<DataField label="Tickets" span={2}>
								{tickets.length === 0 ? (
									<span className="text-fg-muted">No tickets yet.</span>
								) : (
									<div className="mt-1">
										<DataTable
											aria-label="Tickets"
											columns={columns}
											data-testid="tbl-cases-quick-view-tickets"
											getRowId={(t) => t.id}
											rowDataAttrs={(t) => ({
												"data-row": "ticket",
												"data-pot": t.POT,
											})}
											rows={tickets}
										/>
									</div>
								)}
							</DataField>
							{disclosure ? (
								<DataField label="Disclosure" span={2}>
									{disclosure}
								</DataField>
							) : null}
							<DataField label="Next Court Date" span={2}>
								{kase["1stApp"]
									? `${formatDate(kase["1stApp"])}${type ? ` (${type})` : ""}`
									: ""}
							</DataField>
							<DataField label="Total Fee">
								{formatMoney(kase.FeeTotal)}
							</DataField>
							<DataField label="Amount in Trust">
								{formatMoney(m?.inTrust ?? 0)}
							</DataField>
							<DataField label="Balance Owing">
								<span
									className={
										(m?.owing ?? 0) > 0
											? "text-danger font-medium tabular-nums"
											: "tabular-nums"
									}
								>
									{formatMoney(m?.owing ?? 0)}
								</span>
							</DataField>
						</dl>
					</>
				) : (
					<EmptyState
						data-testid="cases-quick-view-unavailable"
						title="This case is not available."
					/>
				)}
			</DialogBody>
			<DialogFooter>
				<Button
					data-testid="cases-quick-view-btn-add-case"
					onPress={() => router.push(newCaseHref(kase?.fkClientID))}
					variant="secondary"
				>
					<Plus aria-hidden="true" className="-ml-1 size-4" strokeWidth={2} />
					Add New Case
				</Button>
				<Button
					data-testid="cases-quick-view-btn-close"
					onPress={dialog.close}
					variant="secondary"
				>
					Close
				</Button>
				<Button
					data-testid="cases-quick-view-btn-open"
					onPress={() => kase && router.push(caseHref(kase.id))}
					variant="primary"
				>
					Open Case
				</Button>
			</DialogFooter>
		</Dialog>
	);
}
