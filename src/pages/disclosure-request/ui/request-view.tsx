"use client";

import { CalendarDays, FileText, Send, Ticket } from "lucide-react";
import { useState } from "react";
import type { Disclosure } from "@/entities/disclosure";
import {
	activeLines,
	type DisclosureData,
	faxText,
	latestPdf,
	nameOf,
	pdfUpToDate,
	type RequestStatus,
	RequestStatusBadge,
	resendSplit,
	SendDialog,
	typeLabel,
} from "@/features/disclosure-flow";
import { formatDate } from "@/shared/lib/format";
import { msg } from "@/shared/lib/messages";
import {
	Banner,
	Button,
	DataField,
	DataTable,
	EmptyState,
	InfoPanel,
	Link,
	Mono,
	PageBody,
	PageHeader,
	SummaryStrip,
	Tab,
	TabList,
	TabPanel,
	Tabs,
	toast,
} from "@/shared/ui";
import { buildTicketRow, PdfTable, ticketColumns } from "./request-parts";

/** SCR-DISC-01, sent or cancelled request: read-only, with Resend for a sent one (BR-DISC-11, 21, 22). */
export function RequestView({
	d,
	status,
	data,
}: {
	d: Disclosure;
	status: RequestStatus;
	data: DisclosureData;
}) {
	const [tab, setTab] = useState("tickets");
	const [resending, setResending] = useState(false);
	const kase = data.cases.find((c) => c.id === d.fkTicketFileNumberID);
	const client = data.clients.find((c) => c.id === d.fkClientID);
	const clientName = nameOf(client);
	const lines = activeLines(d.id, data.lines);
	const tickets = lines
		.map((l) => data.tickets.find((t) => t.id === l.fkTicketID))
		.filter((t): t is NonNullable<typeof t> => !!t);
	const rows = tickets.map((t) =>
		buildTicketRow(t, kase, d, data, { link: true }),
	);
	const pdfCount = data.pdfs.filter((p) => p.fkDisclosureID === d.id).length;
	const sent = status === "Sent";
	const pdfState =
		status === "Cancelled"
			? "N/A"
			: !latestPdf(d.id, data.pdfs)
				? "None"
				: pdfUpToDate(d, data.pdfs)
					? "Up to date"
					: "Out of date";
	const reason = sent
		? "This request has already been sent. Create a new request to change it."
		: "A cancelled request cannot be changed.";
	const canResend =
		resendSplit({ d, lines: data.lines, tickets: data.tickets }).eligible
			.length > 0;

	const resend = () => {
		if (!canResend) {
			toast.error(msg("MSG_DISC_E06"));
			return;
		}
		setResending(true);
	};

	return (
		<PageBody data-testid="page-disclosure-request">
			<PageHeader
				breadcrumbs={[
					{ label: "Disclosure", href: "/disclosure" },
					{ label: clientName },
				]}
				more={[
					{
						id: "case-disclosure",
						label: "Case disclosure",
						href: `/disclosure/cases/${d.fkTicketFileNumberID}`,
						"data-testid": "disclosure-request-btn-case-disclosure",
					},
				]}
				primary={
					sent ? (
						<Button
							data-testid="disclosure-request-btn-resend"
							onPress={resend}
							variant="primary"
						>
							Resend
						</Button>
					) : undefined
				}
				secondary={[
					<Button
						data-testid="disclosure-request-btn-generate-pdf"
						disabledReason={reason}
						isDisabled
						key="pdf"
						variant="secondary"
					>
						Generate PDF
					</Button>,
					<Button
						data-testid="disclosure-request-btn-mark-sent"
						disabledReason={reason}
						isDisabled
						key="sent"
						variant="secondary"
					>
						Mark as Sent
					</Button>,
				]}
				status={<RequestStatusBadge status={status} />}
				title={
					d.ynAdditional
						? "Additional Disclosure Request"
						: "Disclosure Request"
				}
			/>
			<div className="flex flex-col gap-6">
				{status === "Cancelled" ? (
					<Banner
						data-testid="banner-disclosure-request-cancelled"
						tone="danger"
					>
						{`Cancelled on ${formatDate(d.DateDeleted)}: ${d.DeleteReason ?? ""}`}
					</Banner>
				) : null}
				<SummaryStrip
					data-testid="pnl-disclosure-request-summary"
					items={[
						{
							id: "type",
							label: "Type",
							icon: <Send />,
							value: typeLabel(d),
						},
						{
							id: "tickets",
							label: "Tickets",
							icon: <Ticket />,
							value: String(lines.length),
						},
						{
							id: "date-sent",
							label: "Date Sent",
							icon: <CalendarDays />,
							value: d.DateRequested ? formatDate(d.DateRequested) : "Not sent",
						},
						{
							id: "pdf",
							label: "PDF",
							icon: <FileText />,
							value: pdfState,
							tone: pdfState === "Out of date" ? "danger" : "neutral",
						},
					]}
				/>
				<InfoPanel
					aria-label="Request details"
					data-testid="pnl-disclosure-request-info"
					groups={[
						{
							id: "request",
							title: "Request",
							columns: 1,
							children: (
								<>
									<DataField label="Client">
										{client ? (
											<Link
												data-testid="disclosure-request-link-client"
												href={`/clients/${client.id}`}
											>
												{clientName}
											</Link>
										) : null}
									</DataField>
									<DataField label="Case">
										{kase ? (
											<Link
												data-testid="disclosure-request-link-case"
												href={`/cases/${kase.id}`}
											>
												<Mono>{kase.FileNumber}</Mono>
											</Link>
										) : null}
									</DataField>
									<DataField label="Type">{typeLabel(d)}</DataField>
								</>
							),
						},
						{
							id: "delivery",
							title: "Delivery",
							columns: 1,
							children: (
								<>
									<DataField label="Confirm Fax #">
										{faxText(d.FaxArea, d.FaxNum)}
									</DataField>
									<DataField label="Date Sent">
										{d.DateRequested ? formatDate(d.DateRequested) : ""}
									</DataField>
								</>
							),
						},
						...(d.ynAdditional
							? [
									{
										id: "missing-items",
										title: "Missing items",
										columns: 1 as const,
										children: (
											<DataField label="Items requested">
												<span className="whitespace-pre-line">
													{d.AdditionalText ?? ""}
												</span>
											</DataField>
										),
									},
								]
							: []),
					]}
				/>
				<Tabs
					data-testid="disclosure-request-tabs"
					onSelectionChange={(k) => setTab(String(k))}
					selectedKey={tab}
					variant="card"
				>
					<TabList aria-label="Request sections">
						<Tab
							count={lines.length}
							data-testid="disclosure-request-tab-tickets"
							id="tickets"
						>
							Tickets
						</Tab>
						<Tab
							count={pdfCount}
							data-testid="disclosure-request-tab-pdfs"
							id="pdfs"
						>
							PDF Documents
						</Tab>
					</TabList>
					<TabPanel id="tickets">
						<DataTable
							aria-label="Tickets"
							columns={ticketColumns}
							data-testid="tbl-disclosure-tickets"
							empty={<EmptyState title="No ticket on this request." />}
							getRowId={(r) => r.id}
							rowDataAttrs={(r) => ({
								"data-row": "disclosure-ticket",
								"data-pot": r.pot,
							})}
							rows={rows}
						/>
					</TabPanel>
					<TabPanel id="pdfs">
						<PdfTable data={data} disclosureId={d.id} />
					</TabPanel>
				</Tabs>
			</div>
			<SendDialog
				disclosureId={resending ? d.id : null}
				mode="resend"
				onClose={() => setResending(false)}
			/>
		</PageBody>
	);
}
