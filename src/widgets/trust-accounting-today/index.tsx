"use client";

import { Landmark } from "lucide-react";
import { useMemo } from "react";
import { useClients } from "@/entities/client";
import { useClientTrustTransactions } from "@/entities/client-trust-transaction";
import { useClientTrustTransactionStatuses } from "@/entities/client-trust-transaction-status";
import { useClientTrustTransactionTickets } from "@/entities/client-trust-transaction-tickets";
import { useDepositTrusts } from "@/entities/deposit-trust";
import { usePaymentTypes } from "@/entities/payment-type";
import { useProgramSettings } from "@/entities/program-settings";
import { useTickets } from "@/entities/ticket";
import { formatMoney, localDate } from "@/shared/lib/format";
import { msg } from "@/shared/lib/messages";
import { shortfallTickets, trustBalances } from "@/shared/lib/trust-balance";
import { Mono, TodayCard, TodayLine } from "@/shared/ui";

export const TRUST_SHORTFALLS_HREF =
	"/trust-accounting?tab=balances&shortfalls=1";

/** Tickets whose trust book balance is negative (REQ-TRU-12, BR-TRU-04), lowest first, with that balance. */
export function useTrustShortfalls() {
	const [settings] = useProgramSettings();
	const entries = useClientTrustTransactions();
	const entryTickets = useClientTrustTransactionTickets();
	const statuses = useClientTrustTransactionStatuses();
	const paymentTypes = usePaymentTypes();
	const deposits = useDepositTrusts();
	const tickets = useTickets();
	const days = settings?.DaysChequeClears ?? 0;

	return useMemo(() => {
		const balances = trustBalances({
			entries,
			entryTickets,
			statuses,
			paymentTypes,
			deposits,
			daysChequeClears: days,
			today: localDate(),
		});
		return shortfallTickets(balances)
			.map((id) => ({
				ticket: tickets.find((t) => t.id === id),
				book: balances.get(id)?.book ?? 0,
			}))
			.filter((r) => r.ticket && !r.ticket.ynDeleted)
			.sort((a, b) => a.book - b.book);
	}, [entries, entryTickets, statuses, paymentTypes, deposits, days, tickets]);
}

/** Home block "Trust shortfalls" (REQ-TRU-12, BR-TRU-04, MSG_GLOBAL_W01): tickets whose trust book balance is
 *  negative, lowest first; the link opens the Balances tab on "Shortfalls only". */
export function TrustAccountingTodayShortfalls() {
	const rows = useTrustShortfalls();
	const clients = useClients();
	const total = rows.reduce((s, r) => s + r.book, 0);

	return (
		<TodayCard
			aside={
				rows.length > 0 ? (
					<span className="text-body text-fg-muted">
						<span className="text-danger font-semibold tabular-nums">
							{formatMoney(total)}
						</span>{" "}
						in total
					</span>
				) : null
			}
			caption={rows.length === 1 ? "ticket below zero" : "tickets below zero"}
			count={rows.length}
			data-testid="card-trust-shortfalls"
			href={TRUST_SHORTFALLS_HREF}
			icon={<Landmark strokeWidth={1.75} />}
			linkLabel="Open balances"
			title="Trust shortfalls"
			tone="danger"
		>
			<p className="text-caption text-fg-2 bg-rail rounded-badge mb-2 px-3 py-2">
				{msg("MSG_GLOBAL_W01")}
			</p>
			{rows.length === 0 ? (
				<TodayLine>No ticket is in shortfall.</TodayLine>
			) : (
				rows.slice(0, 4).map(({ ticket, book }) => {
					const client = clients.find((c) => c.id === ticket?.fkClientID);
					const name = client
						? client.FirstName
							? `${client.Lastname}, ${client.FirstName}`
							: client.Lastname
						: "";
					return (
						<TodayLine
							aside={formatMoney(book)}
							asideTone="danger"
							key={ticket?.id}
						>
							<Mono>{ticket?.POT}</Mono> · {name}
						</TodayLine>
					);
				})
			)}
		</TodayCard>
	);
}
