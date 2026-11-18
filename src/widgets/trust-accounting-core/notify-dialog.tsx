"use client";

import { useRouter } from "next/navigation";
import { useMemo } from "react";
import {
	updateBillablePaymentEmails,
	useBillablePaymentEmails,
} from "@/entities/billable-payment-emails";
import { useClients } from "@/entities/client";
import { useClientTrustTransactions } from "@/entities/client-trust-transaction";
import { useClientTrustTransactionStatuses } from "@/entities/client-trust-transaction-status";
import { useClientTrustTransactionTickets } from "@/entities/client-trust-transaction-tickets";
import type { ClientTrustTransfer } from "@/entities/client-trust-transfer";
import { useTickets } from "@/entities/ticket";
import { useSession } from "@/shared/lib/session";
import { entryCode, transferState } from "@/shared/lib/trust-balance";
import {
	Badge,
	Button,
	type Column,
	DataTable,
	Dialog,
	DialogBody,
	DialogFooter,
	EmptyState,
	Link,
	MoneyCell,
	Mono,
	toast,
} from "@/shared/ui";

interface NotifyRow {
	id: string;
	ticketId: string;
	clientId: string;
	client: string;
	pot: string;
	amount: number;
	sent: boolean;
}

const SLUG = "trust-accounting-notify";

export interface NotifyDialogProps {
	/** The fee-payment order whose clients are listed; `undefined` keeps the dialog closed. */
	transfer: ClientTrustTransfer | undefined;
	onOpenChange: (open: boolean) => void;
}

/** "Clients to Notify" (REQ-TRU-06 step 9, trimmed): one row per ticket of a fee payment, with Mark as Sent
 *  and a link to the statement. Opened by state from the ledger or right after a fee payment is saved. */
export function NotifyDialog({ transfer, onOpenChange }: NotifyDialogProps) {
	const router = useRouter();
	const role = useSession()?.role;
	const emails = useBillablePaymentEmails();
	const clients = useClients();
	const tickets = useTickets();
	const entries = useClientTrustTransactions();
	const entryTickets = useClientTrustTransactionTickets();
	const statuses = useClientTrustTransactionStatuses();
	const undone = transfer
		? transferState(transfer, entries, statuses) === "Undone"
		: false;

	const rows = useMemo<NotifyRow[]>(() => {
		if (!transfer) return [];
		const payouts = entries.filter(
			(e) =>
				e.fkClientTrustTransferID === transfer.id &&
				entryCode(e, statuses) === "trust-payout",
		);
		return emails
			.filter((m) => m.fkClientTrustTransferID === transfer.id)
			.filter((m) => !(undone && !m.ynEmailSent))
			.map((m) => {
				const ticket = tickets.find((t) => t.id === m.fkTicketID);
				const client = clients.find((c) => c.id === m.fkClientID);
				const amount = entryTickets
					.filter(
						(l) =>
							l.fkTicketID === m.fkTicketID &&
							payouts.some((p) => p.id === l.fkClientTrustTransactionID),
					)
					.reduce((sum, l) => sum + l.Amount, 0);
				return {
					id: m.id,
					ticketId: m.fkTicketID,
					clientId: m.fkClientID,
					client: client
						? client.FirstName
							? `${client.Lastname}, ${client.FirstName}`
							: client.Lastname
						: "",
					pot: ticket?.POT ?? "",
					amount,
					sent: m.ynEmailSent,
				};
			});
	}, [
		transfer,
		emails,
		clients,
		tickets,
		entries,
		entryTickets,
		statuses,
		undone,
	]);

	const columns: Column<NotifyRow>[] = [
		{
			id: "client",
			name: "Client",
			isRowHeader: true,
			render: (r) => (
				<Link
					data-testid="trust-accounting-notify-link-client"
					href={`/clients/${r.clientId}`}
				>
					{r.client}
				</Link>
			),
		},
		{
			id: "offence",
			name: "Offence #",
			width: 136,
			render: (r) => <Mono>{r.pot}</Mono>,
		},
		{
			id: "amount",
			name: "Amount",
			width: 128,
			align: "right",
			render: (r) => <MoneyCell value={r.amount} />,
		},
		{
			id: "sent",
			name: "Sent",
			width: 232,
			render: (r) => (
				<span className="flex items-center gap-3">
					<Badge tone={r.sent ? "open" : "neutral"}>
						{r.sent ? "Sent" : "Not sent"}
					</Badge>
					{role === "ROLE-ADMIN" && !r.sent && !undone ? (
						<Button
							data-testid="trust-accounting-notify-btn-mark-sent"
							onPress={() => {
								updateBillablePaymentEmails(r.id, { ynEmailSent: true });
								toast.success("Marked as sent");
							}}
							size="sm"
							variant="secondary"
						>
							Mark as Sent
						</Button>
					) : null}
				</span>
			),
		},
	];

	return (
		<Dialog
			data-testid={`dlg-${SLUG}`}
			isOpen={Boolean(transfer)}
			onOpenChange={onOpenChange}
			size="lg"
			slug={SLUG}
			title={`Clients to Notify: Voucher ${transfer?.VoucherNumber ?? ""}`}
		>
			<DialogBody slug={SLUG}>
				<DataTable
					aria-label="Clients to notify"
					columns={columns}
					data-testid={`tbl-${SLUG}`}
					empty={
						<EmptyState
							data-testid={`${SLUG}-empty`}
							title="No client is waiting for a notice."
						/>
					}
					getRowId={(r) => r.id}
					onRowAction={(r) =>
						router.push(
							`/billing/${r.ticketId}?dialog=billing-statement&tickets=${r.ticketId}`,
						)
					}
					rowActions={[
						{
							id: "statement",
							label: "Statement",
							onAction: (r) =>
								router.push(
									`/billing/${r.ticketId}?dialog=billing-statement&tickets=${r.ticketId}`,
								),
						},
					]}
					rowDataAttrs={(r) => ({
						"data-row": "notify",
						"data-ticket-id": r.ticketId,
					})}
					rows={rows}
				/>
			</DialogBody>
			<DialogFooter>
				<Button
					data-testid={`${SLUG}-btn-close`}
					onPress={() => onOpenChange(false)}
					variant="secondary"
				>
					Close
				</Button>
			</DialogFooter>
		</Dialog>
	);
}
