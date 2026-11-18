"use client";

import { useMemo } from "react";
import { useCases } from "@/entities/case";
import { useClientTrustTransactions } from "@/entities/client-trust-transaction";
import { useClientTrustTransactionStatuses } from "@/entities/client-trust-transaction-status";
import { useClientTrustTransactionTickets } from "@/entities/client-trust-transaction-tickets";
import { useCosts } from "@/entities/cost";
import { useDepositTrusts } from "@/entities/deposit-trust";
import { usePaymentTypes } from "@/entities/payment-type";
import { useProgramSettings } from "@/entities/program-settings";
import { useTickets } from "@/entities/ticket";
import { useTicketBillables } from "@/entities/ticket-billable";
import { localDate } from "@/shared/lib/format";
import {
	type CaseMoney,
	caseMoney,
	ticketFee,
} from "@/shared/lib/ticket-money";
import { trustBalances } from "@/shared/lib/trust-balance";

/** Trust balances per ticket (plan/_shared.md §2). Only gathers the hooks; the formula is `trustBalances`. */
export function useTrustBalances() {
	const [settings] = useProgramSettings();
	const entries = useClientTrustTransactions();
	const entryTickets = useClientTrustTransactionTickets();
	const statuses = useClientTrustTransactionStatuses();
	const paymentTypes = usePaymentTypes();
	const deposits = useDepositTrusts();
	const days = settings?.DaysChequeClears ?? 0;
	const today = localDate();
	return useMemo(
		() =>
			trustBalances({
				entries,
				entryTickets,
				statuses,
				paymentTypes,
				deposits,
				daysChequeClears: days,
				today,
			}),
		[entries, entryTickets, statuses, paymentTypes, deposits, days, today],
	);
}

export type CaseMoneyRow = CaseMoney & {
	/** Σ per ticket of `ticketFee(fees, [])`, to compare with `Case.FeeTotal` (SCR-CASE-14 "CAP Used"). */
	capUsed: number;
	/** Some ticket of the Case has funds that are not available yet (hint "Available funds only"). */
	hasUnavailable: boolean;
};

/** Money of every Case not deleted, keyed by Case id. Gathers hooks and calls `caseMoney` / `ticketFee`. */
export function useCaseMoneyMap(): Map<string, CaseMoneyRow> {
	const cases = useCases();
	const tickets = useTickets();
	const fees = useTicketBillables();
	const costs = useCosts();
	const trust = useTrustBalances();
	return useMemo(() => {
		const byCase = new Map<string, string[]>();
		for (const t of tickets) {
			if (t.ynDeleted) continue;
			const list = byCase.get(t.fkTicketFileNumberID) ?? [];
			list.push(t.id);
			byCase.set(t.fkTicketFileNumberID, list);
		}
		const feesByTicket = new Map<string, typeof fees>();
		for (const l of fees) {
			const list = feesByTicket.get(l.fkTicketID) ?? [];
			list.push(l);
			feesByTicket.set(l.fkTicketID, list);
		}
		const map = new Map<string, CaseMoneyRow>();
		for (const c of cases) {
			if (c.ynDeleted) continue;
			const ids = byCase.get(c.id) ?? [];
			const m = caseMoney(c.FeeTotal, ids, fees, costs, trust);
			let capUsed = 0;
			for (const id of ids)
				capUsed += ticketFee(feesByTicket.get(id) ?? [], []);
			map.set(c.id, {
				...m,
				capUsed,
				hasUnavailable: ids.some((id) => trust.get(id)?.hasUnavailable),
			});
		}
		return map;
	}, [cases, tickets, fees, costs, trust]);
}
