"use client";

import { ArrowLeftRight } from "lucide-react";
import { useMemo } from "react";
import { useBankAccounts } from "@/entities/bank-account";
import { useBankAccountReconcileds } from "@/entities/bank-account-reconciled";
import { useBankTypes } from "@/entities/bank-type";
import { localDate } from "@/shared/lib/format";
import { formatMonth, monthsToReconcile } from "@/shared/lib/reconcile";
import { Link, TodayCard, TodayLine } from "@/shared/ui";

/** Trust accounts whose next month has ended without being reconciled, oldest month first
 *  (REQ-BNK-01, BR-BNK-04, BR-BNK-05, BR-BNK-19). */
export function useMonthsToReconcile() {
	const accounts = useBankAccounts();
	const types = useBankTypes();
	const closed = useBankAccountReconcileds();
	return useMemo(() => {
		const trust = new Set(
			types.filter((t) => t.SystemCode === "trust").map((t) => t.id),
		);
		return monthsToReconcile(
			accounts.filter((a) => trust.has(a.fkBankTypeID)),
			closed,
			localDate(),
		);
	}, [accounts, types, closed]);
}

/** Link of the block: straight to the account when only one is behind. */
export function monthsToReconcileHref(
	rows: ReturnType<typeof useMonthsToReconcile>,
): string {
	return rows.length === 1 && rows[0]
		? `/bank-reconciliation?account=${rows[0].account.id}`
		: "/bank-reconciliation";
}

/** Home block "Months to reconcile" (REQ-BNK-01, BR-BNK-04, BR-BNK-05, BR-BNK-19): trust accounts whose next month has
 *  ended without being reconciled, oldest month first; the link opens the reconciliation page. */
export function MonthsToReconcileToday() {
	const rows = useMonthsToReconcile();

	return (
		<TodayCard
			caption={
				rows.length === 1 ? "trust account behind" : "trust accounts behind"
			}
			count={rows.length}
			data-testid="card-months-to-reconcile"
			href={monthsToReconcileHref(rows)}
			icon={<ArrowLeftRight strokeWidth={1.75} />}
			linkLabel="Open reconciliation"
			title="Months to reconcile"
			tone="warning"
		>
			{rows.length === 0 ? (
				<TodayLine>Every trust account is up to date.</TodayLine>
			) : (
				rows.slice(0, 5).map(({ account, month }) => (
					<TodayLine key={account.id}>
						<Link
							className="flex w-full items-center justify-between gap-4"
							data-testid={`card-months-to-reconcile-row-${account.id}`}
							href={`/bank-reconciliation?account=${account.id}&month=${month}`}
							tone="plain"
						>
							<span className="truncate">{account.AccountName}</span>
							<span className="text-warning shrink-0 font-medium tabular-nums">
								{formatMonth(month)}
							</span>
						</Link>
					</TodayLine>
				))
			)}
		</TodayCard>
	);
}
