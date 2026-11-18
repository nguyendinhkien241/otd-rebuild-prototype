"use client";

import { Plus } from "lucide-react";
import { useParams, useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import type { Disclosure } from "@/entities/disclosure";
import {
	type DisclosureTickets,
	DisclosureTicketsLineStatusLabels,
} from "@/entities/disclosure-tickets";
import type { Ticket } from "@/entities/ticket";
import {
	type DisclosureState,
	DisclosureStateBadge,
	lineState,
	nameOf,
	type TicketAction,
	TicketActionDialogs,
	ticketState,
	useDisclosureData,
} from "@/features/disclosure-flow";
import { msg } from "@/shared/lib/messages";
import { useDialogParam } from "@/shared/lib/use-dialog-param";
import {
	Button,
	type Column,
	DataTable,
	DateCell,
	EmptyState,
	Link,
	Mono,
	PageBody,
	PageHeader,
	type RowAction,
} from "@/shared/ui";
import { TicketDialog } from "./ui/ticket-dialog";

interface Row {
	key: string;
	line: DisclosureTickets;
	disclosure: Disclosure;
	ticket: Ticket;
	requested?: string;
	ready?: string;
	received?: string;
	reviewed?: string;
	missing: string;
	state: DisclosureState | null;
}

function buildRow(line: DisclosureTickets, d: Disclosure, t: Ticket): Row {
	if (d.ynAdditional)
		return {
			key: line.id,
			line,
			disclosure: d,
			ticket: t,
			requested: line.DateRequested,
			received: line.DateReceived,
			reviewed: line.DateReviewed,
			missing: (d.AdditionalText ?? "").split("\n").filter(Boolean).join("; "),
			state: lineState(line),
		};
	// only the current FULL request of the ticket shows the dates (D-DISC-50)
	const current = t.fkDisclosureID === d.id;
	return {
		key: line.id,
		line,
		disclosure: d,
		ticket: t,
		requested: current ? t.DateDisclosureRequested : undefined,
		ready: current ? t.DateDisclosureReady : undefined,
		received: current ? t.DateDisclosureReceived : undefined,
		reviewed: current ? t.DateDisclosureReviewed : undefined,
		missing: "",
		state: current ? ticketState(t) : null,
	};
}

/** SCR-DISC-08: every FULL and Additional request of a case, ticket by ticket (tab "Disclosure" of a case). */
export default function DisclosureCase() {
	const router = useRouter();
	const params = useParams<{ id: string }>();
	const id = params?.id ?? "";
	const data = useDisclosureData();
	const ticketDialog = useDialogParam("disclosure-ticket", {
		clear: ["ticket"],
	});
	const [action, setAction] = useState<TicketAction | null>(null);

	const kase = data.cases.find((c) => c.id === id);
	const client = data.clients.find((c) => c.id === kase?.fkClientID);

	const { full, additional } = useMemo(() => {
		const full: Row[] = [];
		const additional: Row[] = [];
		for (const line of data.lines) {
			const d = data.disclosures.find((x) => x.id === line.fkDisclosureID);
			const t = data.tickets.find((x) => x.id === line.fkTicketID);
			if (!d || !t || d.ynDeleted || t.ynDeleted) continue;
			if (d.fkTicketFileNumberID !== id) continue;
			(d.ynAdditional ? additional : full).push(buildRow(line, d, t));
		}
		const byRequest = (a: Row, b: Row) =>
			(b.requested ?? "").localeCompare(a.requested ?? "") ||
			a.ticket.POT.localeCompare(b.ticket.POT);
		return {
			full: full.sort(byRequest),
			additional: additional.sort(byRequest),
		};
	}, [data.lines, data.disclosures, data.tickets, id]);

	if (!kase)
		return (
			<PageBody data-testid="page-disclosure-case">
				<PageHeader
					breadcrumbs={[
						{ label: "Cases", href: "/cases" },
						{ label: "Disclosure" },
					]}
					title="Disclosure"
				/>
				<EmptyState title="This case does not exist." />
			</PageBody>
		);

	const isFull = (r: Row) => !r.disclosure.ynAdditional;
	const target = (r: Row) => ({
		ticketId: r.ticket.id,
		lineId: r.disclosure.ynAdditional ? r.line.id : undefined,
	});
	const sent = (r: Row) => r.line.LineStatus === "Sent";
	const notOnRequestReason = (r: Row) =>
		r.line.LineStatus === "Cancelled"
			? "This ticket is no longer on the request."
			: msg("MSG_DISC_E14");

	const actions = (
		slug: "disclosure-full" | "disclosure-additional",
	): RowAction<Row>[] => [
		{
			id: "open",
			label: "Open Request",
			"data-testid": `${slug}-btn-open`,
			onAction: (r) => router.push(`/disclosure/${r.disclosure.id}`),
		},
		{
			id: "ticket",
			label: "Ticket Panel",
			"data-testid": `${slug}-btn-ticket`,
			isHidden: (r) => !isFull(r),
			onAction: (r) => ticketDialog.openWith({ ticket: r.ticket.id }),
		},
		{
			id: "received",
			label: "Mark as Received",
			"data-testid": `${slug}-btn-received`,
			isDisabled: (r) => !sent(r) || !!r.received,
			disabledReason: (r) =>
				!sent(r)
					? notOnRequestReason(r)
					: "Disclosure has already been received for this ticket.",
			onAction: (r) => setAction({ kind: "received", target: target(r) }),
		},
		{
			id: "reviewed",
			label: "Mark as Reviewed",
			"data-testid": `${slug}-btn-reviewed`,
			isHidden: (r) => !!r.reviewed,
			isDisabled: (r) => !r.received,
			disabledReason: () => msg("MSG_DISC_E17"),
			onAction: (r) => setAction({ kind: "reviewed", target: target(r) }),
		},
		{
			id: "edit-date",
			label: "Edit / Clear Date",
			"data-testid": `${slug}-btn-edit-date`,
			isDisabled: (r) => !sent(r),
			disabledReason: notOnRequestReason,
			onAction: (r) => setAction({ kind: "edit-date", target: target(r) }),
		},
		{
			id: "cancel-ticket",
			label: "Cancel from Request",
			danger: true,
			"data-testid": `${slug}-btn-cancel-ticket`,
			isDisabled: (r) => !sent(r) || !!r.received,
			disabledReason: (r) =>
				!sent(r) ? notOnRequestReason(r) : msg("MSG_DISC_E09"),
			onAction: (r) => setAction({ kind: "cancel-ticket", target: target(r) }),
		},
	];

	const common = (kind: "full" | "additional"): Column<Row>[] => [
		{
			id: "pot",
			name: "POT",
			width: 136,
			isRowHeader: true,
			render: (r) => (
				<Link
					data-testid={`disclosure-${kind}-link-pot`}
					href={`/disclosure/${r.disclosure.id}`}
				>
					<Mono>{r.ticket.POT}</Mono>
				</Link>
			),
		},
		{
			id: "requested",
			name: "Date of Request",
			width: 144,
			render: (r) => <DateCell value={r.requested} />,
		},
	];
	const tail: Column<Row>[] = [
		{
			id: "status",
			name: "Status",
			width: 144,
			render: (r) => <DisclosureStateBadge state={r.state} />,
		},
		{
			id: "line",
			name: "Line",
			width: 104,
			render: (r) => DisclosureTicketsLineStatusLabels[r.line.LineStatus],
		},
	];
	const dates = (withReady: boolean): Column<Row>[] => [
		...(withReady
			? [
					{
						id: "ready",
						name: "Ready for Pickup",
						width: 144,
						render: (r: Row) => <DateCell value={r.ready} />,
					},
				]
			: []),
		{
			id: "received",
			name: "Date Received",
			width: 144,
			render: (r) => <DateCell value={r.received} />,
		},
		{
			id: "reviewed",
			name: "Date Reviewed",
			width: 144,
			render: (r) => <DateCell value={r.reviewed} />,
		},
	];

	const fullColumns: Column<Row>[] = [
		...common("full"),
		...dates(true),
		...tail,
	];
	const additionalColumns: Column<Row>[] = [
		common("additional")[0] as Column<Row>,
		{
			id: "missing-items",
			name: "Missing Items",
			render: (r) => r.missing,
		},
		common("additional")[1] as Column<Row>,
		...dates(false),
		...tail,
	];

	const goNew = (additionalReq: boolean) =>
		router.push(
			`/disclosure/new?case=${id}${additionalReq ? "&additional=1" : ""}`,
		);

	return (
		<PageBody data-testid="page-disclosure-case">
			<PageHeader
				breadcrumbs={[
					{ label: "Cases", href: "/cases" },
					{ label: String(kase.FileNumber), href: `/cases/${kase.id}` },
					{ label: "Disclosure" },
				]}
				primary={
					<Button
						data-testid="disclosure-case-btn-request"
						onPress={() => goNew(false)}
						variant="primary"
					>
						Disclosure Request
					</Button>
				}
				secondary={[
					<Button
						data-testid="disclosure-case-btn-additional"
						key="additional"
						onPress={() => goNew(true)}
						variant="secondary"
					>
						<Plus aria-hidden="true" className="-ml-1 size-4" strokeWidth={2} />
						New Additional Request
					</Button>,
				]}
				title={
					<>
						Disclosure <Mono>{kase.FileNumber}</Mono>
						<span className="text-fg-muted text-lead ml-3 font-normal">
							{nameOf(client)}
						</span>
					</>
				}
			/>
			<div className="flex flex-col gap-10">
				<section aria-labelledby="disclosure-full-heading">
					<h2
						className="text-heading text-fg mb-3 font-semibold"
						id="disclosure-full-heading"
					>
						Full Request
					</h2>
					<DataTable
						aria-label="Full Request"
						columns={fullColumns}
						data-testid="tbl-disclosure-full"
						empty={
							<EmptyState
								action={
									<Button
										data-testid="disclosure-full-empty-btn-request"
										onPress={() => goNew(false)}
										variant="secondary"
									>
										Disclosure Request
									</Button>
								}
								title="No full disclosure request on this case yet."
							/>
						}
						getRowId={(r) => r.key}
						onRowAction={(r) => router.push(`/disclosure/${r.disclosure.id}`)}
						rowActions={actions("disclosure-full")}
						rowDataAttrs={(r) => ({
							"data-row": "disclosure-line",
							"data-pot": r.ticket.POT,
						})}
						rows={full}
					/>
				</section>
				<section aria-labelledby="disclosure-additional-heading">
					<h2
						className="text-heading text-fg mb-3 font-semibold"
						id="disclosure-additional-heading"
					>
						Additional
					</h2>
					<DataTable
						aria-label="Additional"
						columns={additionalColumns}
						data-testid="tbl-disclosure-additional"
						empty={
							<EmptyState
								description="An additional request needs a ticket whose full request has been reviewed."
								title="No additional request yet."
							/>
						}
						getRowId={(r) => r.key}
						onRowAction={(r) => router.push(`/disclosure/${r.disclosure.id}`)}
						rowActions={actions("disclosure-additional")}
						rowDataAttrs={(r) => ({
							"data-row": "disclosure-line",
							"data-pot": r.ticket.POT,
						})}
						rows={additional}
					/>
				</section>
			</div>
			<TicketDialog caseId={id} onAction={setAction} />
			<TicketActionDialogs action={action} onClose={() => setAction(null)} />
		</PageBody>
	);
}
