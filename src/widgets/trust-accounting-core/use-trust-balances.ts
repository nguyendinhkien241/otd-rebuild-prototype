"use client";

import { useMemo } from "react";
import { useClientTrustTransactions } from "@/entities/client-trust-transaction";
import { useClientTrustTransactionStatuses } from "@/entities/client-trust-transaction-status";
import { useClientTrustTransactionTickets } from "@/entities/client-trust-transaction-tickets";
import { useDepositTrusts } from "@/entities/deposit-trust";
import { usePaymentTypes } from "@/entities/payment-type";
import { useProgramSettings } from "@/entities/program-settings";
import { localDate } from "@/shared/lib/format";
import { trustBalances } from "@/shared/lib/trust-balance";

/** Book and available balance of every ticket (plan/_shared.md §2): the formula lives in `trustBalances`. */
export function useTrustBalances() {
	const [settings] = useProgramSettings();
	const entries = useClientTrustTransactions();
	const entryTickets = useClientTrustTransactionTickets();
	const statuses = useClientTrustTransactionStatuses();
	const paymentTypes = usePaymentTypes();
	const deposits = useDepositTrusts();
	const days = settings?.DaysChequeClears ?? 0;
	return useMemo(
		() =>
			trustBalances({
				entries,
				entryTickets,
				statuses,
				paymentTypes,
				deposits,
				daysChequeClears: days,
				today: localDate(),
			}),
		[entries, entryTickets, statuses, paymentTypes, deposits, days],
	);
}
