"use client";

import { Ellipsis } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import {
	DisclosureStateBadge,
	nameOf,
	type TicketAction,
	TicketDatesGrid,
	TicketRequestsTable,
	ticketState,
	useDisclosureData,
} from "@/features/disclosure-flow";
import { msg } from "@/shared/lib/messages";
import { useDialogParam } from "@/shared/lib/use-dialog-param";
import {
	Button,
	Dialog,
	DialogBody,
	EmptyState,
	IconButton,
	Menu,
	MenuItem,
	MenuTrigger,
	Mono,
} from "@/shared/ui";

const SLUG = "disclosure-ticket";

/** SCR-DISC-02: disclosure panel of one ticket (`?dialog=disclosure-ticket&ticket=<id>[&returnTo=<path>]`).
 *  Opened from a queue (overdue, ready) it goes back to that queue when it closes. */
export function TicketDialog({
	caseId,
	onAction,
}: {
	caseId: string;
	onAction: (a: TicketAction) => void;
}) {
	const router = useRouter();
	const dialog = useDialogParam(SLUG, { clear: ["ticket", "returnTo"] });
	const params = useSearchParams();
	const data = useDisclosureData();
	const caseTickets = data.tickets
		.filter((t) => t.fkTicketFileNumberID === caseId && !t.ynDeleted)
		.sort((a, b) => a.id.localeCompare(b.id));
	const wanted = params?.get("ticket");
	const rawReturn = params?.get("returnTo") ?? "";
	const returnTo =
		rawReturn.startsWith("/") && !rawReturn.startsWith("//")
			? rawReturn
			: undefined;
	const ticket = wanted
		? data.tickets.find(
				(t) => t.id === wanted && t.fkTicketFileNumberID === caseId,
			)
		: caseTickets[0];
	const client = data.clients.find((c) => c.id === ticket?.fkClientID);
	const state = ticket ? ticketState(ticket) : null;
	const hasRequest = !!ticket?.DateDisclosureRequested;
	const received = !!ticket?.DateDisclosureReceived;
	const act = (kind: TicketAction["kind"]) =>
		ticket && onAction({ kind, target: { ticketId: ticket.id } });

	const noRequest = msg("MSG_DISC_E14");
	const receivedReason = !hasRequest
		? noRequest
		: received
			? "Disclosure has already been received for this ticket."
			: undefined;
	const readyReason = !hasRequest
		? noRequest
		: received
			? msg("MSG_DISC_E07")
			: undefined;
	const reviewedReason = received ? undefined : msg("MSG_DISC_E17");
	const cancelReason = !hasRequest
		? noRequest
		: received
			? msg("MSG_DISC_E09")
			: undefined;

	const primaryIs =
		state === "Awaiting" || state === "Ready for Pickup"
			? "received"
			: state === "Received"
				? "reviewed"
				: null;

	/** Steps that are not the main one live in the ⋯ menu; a step the state does not allow is dimmed with its reason. */
	const steps: {
		id: string;
		kind: TicketAction["kind"];
		label: string;
		reason: string | undefined;
	}[] = [
		...(ticket?.DateDisclosureReady
			? []
			: [
					{
						id: "ready",
						kind: "ready" as const,
						label: "Mark as Ready for Pickup",
						reason: readyReason,
					},
				]),
		...(primaryIs === "received"
			? []
			: [
					{
						id: "received",
						kind: "received" as const,
						label: "Mark as Received",
						reason: receivedReason,
					},
				]),
		...(ticket?.DateDisclosureReviewed || primaryIs === "reviewed"
			? []
			: [
					{
						id: "reviewed",
						kind: "reviewed" as const,
						label: "Mark as Reviewed",
						reason: reviewedReason,
					},
				]),
	];

	return (
		<Dialog
			data-testid="dlg-disclosure-ticket"
			isOpen={dialog.isOpen}
			onOpenChange={(open) => {
				if (!open && returnTo) router.push(returnTo);
				else dialog.onOpenChange(open);
			}}
			size="lg"
			slug={SLUG}
			title={
				ticket
					? `Ticket Disclosure: ${ticket.POT} (${nameOf(client)})`
					: "Ticket Disclosure"
			}
		>
			<DialogBody slug={SLUG}>
				{!ticket ? (
					<EmptyState title="This ticket is not on this case." />
				) : (
					<div className="flex flex-col gap-6">
						<div className="flex items-center gap-3">
							<Mono>{ticket.POT}</Mono>
							<DisclosureStateBadge
								data-testid="badge-disclosure-ticket-status"
								state={state}
							/>
						</div>
						<TicketDatesGrid ticket={ticket} />
						<section className="flex flex-col gap-3">
							<h3 className="text-body text-fg font-semibold">
								Requests of Ticket
							</h3>
							<TicketRequestsTable ticketId={ticket.id} />
						</section>
					</div>
				)}
			</DialogBody>
			{ticket ? (
				<footer className="border-line flex shrink-0 items-center gap-2 border-t px-6 py-3.5">
					<Button
						data-testid="disclosure-ticket-btn-cancel-ticket"
						disabledReason={cancelReason}
						isDisabled={!!cancelReason}
						onPress={() => act("cancel-ticket")}
						variant="danger"
					>
						Cancel from Request
					</Button>
					<div className="ml-auto flex items-center gap-2">
						<Button
							data-testid="disclosure-ticket-btn-edit-date"
							disabledReason={hasRequest ? undefined : noRequest}
							isDisabled={!hasRequest}
							onPress={() => act("edit-date")}
							variant="secondary"
						>
							Edit / Clear Date
						</Button>
						{steps.length > 0 ? (
							<MenuTrigger>
								<IconButton
									data-testid="disclosure-ticket-btn-more"
									icon={<Ellipsis />}
									label="More steps"
								/>
								<Menu
									aria-label="More steps"
									data-testid="disclosure-ticket-btn-more-list"
									disabledKeys={steps.filter((s) => s.reason).map((s) => s.id)}
									onAction={(key) =>
										act(steps.find((s) => s.id === key)?.kind ?? "ready")
									}
								>
									{steps.map((s) => (
										<MenuItem
											data-testid={`disclosure-ticket-btn-${s.id}`}
											disabledReason={s.reason}
											id={s.id}
											isDisabled={!!s.reason}
											key={s.id}
										>
											{s.label}
										</MenuItem>
									))}
								</Menu>
							</MenuTrigger>
						) : null}
						{primaryIs ? (
							<Button
								data-testid={`disclosure-ticket-btn-${primaryIs}`}
								onPress={() => act(primaryIs)}
								variant="primary"
							>
								{primaryIs === "received"
									? "Mark as Received"
									: "Mark as Reviewed"}
							</Button>
						) : null}
					</div>
				</footer>
			) : null}
		</Dialog>
	);
}
