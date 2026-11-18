"use client";

import { useCallback } from "react";
import { useClientTrustTransactions } from "@/entities/client-trust-transaction";
import { useClientTrustTransactionStatuses } from "@/entities/client-trust-transaction-status";
import { useClientTrustTransactionTickets } from "@/entities/client-trust-transaction-tickets";
import { useDepositTrusts } from "@/entities/deposit-trust";
import { usePaymentTypes } from "@/entities/payment-type";
import { useProgramSettings } from "@/entities/program-settings";
import { formatMoney, localDate } from "@/shared/lib/format";
import { MESSAGE_PARTS } from "@/shared/lib/messages";
import {
	type TrustEntry,
	type TrustEntryTicket,
	trustBalances,
} from "@/shared/lib/trust-balance";

export interface TrustShortage {
	ticketId: string;
	available: number;
	requested: number;
	short: number;
}

/** MSG_GLOBAL_E08 with its three amounts. */
export function formatE08(s: TrustShortage): string {
	const p = MESSAGE_PARTS.MSG_GLOBAL_E08 ?? [];
	return `${p[0]} ${formatMoney(s.available)}${p[2]} ${formatMoney(s.requested)}${p[4]} ${formatMoney(s.short)}${p[6]}`;
}

/** CBR-16 for writes the page makes: add the entries that WOULD be written, recompute `trustBalances` and report each
 *  ticket whose available balance would go negative because of them. Nothing is written. */
export function useTrustCheck() {
	const [settings] = useProgramSettings();
	const entries = useClientTrustTransactions();
	const entryTickets = useClientTrustTransactionTickets();
	const statuses = useClientTrustTransactionStatuses();
	const paymentTypes = usePaymentTypes();
	const deposits = useDepositTrusts();
	const days = settings?.DaysChequeClears ?? 0;
	return useCallback(
		(
			add: { entries: TrustEntry[]; lines: TrustEntryTicket[] },
			ticketIds: string[],
		): TrustShortage[] => {
			const base = {
				statuses,
				paymentTypes,
				deposits,
				daysChequeClears: days,
				today: localDate(),
			};
			const before = trustBalances({ ...base, entries, entryTickets });
			const after = trustBalances({
				...base,
				entries: [...entries, ...add.entries],
				entryTickets: [...entryTickets, ...add.lines],
			});
			const out: TrustShortage[] = [];
			for (const id of ticketIds) {
				const b = before.get(id)?.available ?? 0;
				const a = after.get(id)?.available ?? 0;
				if (a < 0 && a < b)
					out.push({
						ticketId: id,
						available: b,
						requested: Math.round((b - a) * 100) / 100,
						short: Math.round(-a * 100) / 100,
					});
			}
			return out;
		},
		[entries, entryTickets, statuses, paymentTypes, deposits, days],
	);
}
