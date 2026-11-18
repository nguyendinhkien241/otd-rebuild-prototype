"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useMemo } from "react";
import { useBankAccountReconcileds } from "@/entities/bank-account-reconciled";
import { localDate } from "@/shared/lib/format";
import {
	addMonths,
	formatMonth,
	monthKey,
	nextMonthToReconcile,
} from "@/shared/lib/reconcile";
import { Select } from "@/shared/ui";
import { useTrustAccounts } from "./use-reconcile-view";

export {
	type ChequeRow,
	type CloseOutcome,
	type DepositRow,
	type ErrorRow,
	type MonthState,
	type ReconcileView,
	useReconcileView,
	useTrustAccounts,
} from "./use-reconcile-view";

/** Page state on the URL (`?account=<id>&month=<YYYY-MM>`, read and written with `router.replace`):
 *  default account = the first trust account that has a cut-off date; default month = the next month to reconcile. */
export function useReconParams() {
	const router = useRouter();
	const pathname = usePathname() ?? "/";
	const params = useSearchParams();
	const accounts = useTrustAccounts();
	const closed = useBankAccountReconcileds();

	const account =
		accounts.find((a) => a.id === params?.get("account")) ??
		accounts.find((a) => a.DateTimeStamp) ??
		accounts[0];
	const month =
		params?.get("month") ??
		(account ? nextMonthToReconcile(account, closed) : undefined) ??
		"";

	const replace = (patch: Record<string, string | null>) => {
		const next = new URLSearchParams(params?.toString() ?? "");
		for (const [k, v] of Object.entries(patch)) {
			if (v === null) next.delete(k);
			else next.set(k, v);
		}
		const qs = next.toString();
		router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
	};

	return {
		accounts,
		account,
		accountId: account?.id ?? "",
		month,
		setAccount: (id: string) => replace({ account: id, month: null }),
		setMonth: (m: string) => replace({ month: m }),
	};
}

export function AccountSelect({
	accounts,
	value,
	onChange,
	"data-testid": testId,
}: {
	accounts: { id: string; AccountName: string }[];
	value: string;
	onChange: (id: string) => void;
	"data-testid": string;
}) {
	return (
		<Select
			data-testid={testId}
			isRequired
			label="Account"
			onChange={(k) => k && onChange(String(k))}
			options={accounts.map((a) => ({ id: a.id, label: a.AccountName }))}
			value={value || null}
		/>
	);
}

/** "Month to Reconcile": every ended month from the one holding the cut-off date, plus the next month to reconcile;
 *  closed months are marked "(reconciled)". */
export function MonthSelect({
	account,
	value,
	onChange,
	"data-testid": testId,
}: {
	account: { id: string; DateTimeStamp?: string } | undefined;
	value: string;
	onChange: (month: string) => void;
	"data-testid": string;
}) {
	const closed = useBankAccountReconcileds();
	const options = useMemo(() => {
		if (!account?.DateTimeStamp) return [];
		const first = monthKey(account.DateTimeStamp);
		const lastEnded = addMonths(monthKey(localDate()), -1);
		const next = nextMonthToReconcile(account, closed) ?? lastEnded;
		const last = [next, lastEnded].sort().at(-1) ?? lastEnded;
		const done = new Set(
			closed
				.filter((c) => c.fkBankAccountID === account.id)
				.map((c) => monthKey(c.DateReconciledFrom)),
		);
		const out: { id: string; label: string }[] = [];
		for (let m = first; m <= last; m = addMonths(m, 1))
			out.push({
				id: m,
				label: done.has(m) ? `${formatMonth(m)} (reconciled)` : formatMonth(m),
			});
		if (value && !out.some((o) => o.id === value))
			out.push({ id: value, label: formatMonth(value) });
		return out.reverse();
	}, [account, closed, value]);
	return (
		<Select
			data-testid={testId}
			description={
				account?.DateTimeStamp ? undefined : "Set the cut-off date first."
			}
			isDisabled={!account?.DateTimeStamp}
			isRequired
			label="Month to Reconcile"
			onChange={(k) => k && onChange(String(k))}
			options={options}
			value={value || null}
		/>
	);
}
