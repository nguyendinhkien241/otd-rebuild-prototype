"use client";

import { useSearchParams } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { logAudit } from "@/entities/audit-entry";
import { getBankAccount } from "@/entities/bank-account";
import { useBankAccountReconcileds } from "@/entities/bank-account-reconciled";
import { useClients } from "@/entities/client";
import {
	createClientTrustTransaction,
	useClientTrustTransactions,
} from "@/entities/client-trust-transaction";
import { useClientTrustTransactionStatuses } from "@/entities/client-trust-transaction-status";
import {
	createClientTrustTransactionTickets,
	useClientTrustTransactionTickets,
} from "@/entities/client-trust-transaction-tickets";
import { useTickets } from "@/entities/ticket";
import { formatDate, formatMoney, localDate } from "@/shared/lib/format";
import { MESSAGE_PARTS, msg } from "@/shared/lib/messages";
import { lastReconciledDate } from "@/shared/lib/reconcile";
import { useSession } from "@/shared/lib/session";
import {
	effectiveAmounts,
	entryCode,
	receiptState,
	type TrustEntry,
	type TrustEntryTicket,
} from "@/shared/lib/trust-balance";
import { useDialogParam } from "@/shared/lib/use-dialog-param";
import {
	CAD,
	type Column,
	DataTable,
	type FieldErrorRef,
	FieldSpan,
	FormDialog,
	FormSection,
	type Key,
	MoneyCell,
	Mono,
	NumberField,
	Radio,
	RadioGroup,
	Select,
	TextField,
	toast,
} from "@/shared/ui";

const SLUG = "trust-accounting-adjust";
const F = {
	receipt: "select-trust-accounting-adjust-receipt",
	direction: "input-trust-accounting-adjust-direction",
	tickets: "tbl-trust-accounting-adjust-tickets",
	reason: "input-trust-accounting-adjust-reason",
};

/** CBR-16 check supplied by the page (`useTrustCheck`): tickets whose available balance would go negative. */
export interface AdjustShortage {
	ticketId: string;
	available: number;
	requested: number;
	short: number;
}

export interface TrustAccountingAdjustDialogProps {
	onDone: (result: { saved: boolean }) => void;
	check: (
		add: { entries: TrustEntry[]; lines: TrustEntryTicket[] },
		ticketIds: string[],
	) => AdjustShortage[];
	formatShortage: (s: AdjustShortage) => string;
}

interface Row {
	id: string;
	pot: string;
	current: number;
}

/** Adjust Receipt (SCR-TRU-04, REQ-TRU-04): increase or decrease the amount of a receipt that is already on a deposit,
 *  by ticket. Open with `?dialog=trust-accounting-adjust&entry=<id>`. */
export function TrustAccountingAdjustDialog(
	props: TrustAccountingAdjustDialogProps,
) {
	const dialog = useDialogParam(SLUG, { clear: ["entry"] });
	if (!dialog.isOpen) return null;
	return <AdjustForm {...props} />;
}

function AdjustForm({
	onDone,
	check,
	formatShortage,
}: TrustAccountingAdjustDialogProps) {
	const params = useSearchParams();
	const entryId = params?.get("entry") ?? "";
	const session = useSession();
	const entries = useClientTrustTransactions();
	const entryTickets = useClientTrustTransactionTickets();
	const statuses = useClientTrustTransactionStatuses();
	const tickets = useTickets();
	const clients = useClients();
	const closed = useBankAccountReconcileds();

	const current = entries.find((e) => e.id === entryId);
	const problem =
		!current ||
		session?.role !== "ROLE-ADMIN" ||
		entryCode(current, statuses) !== "trust-receipt" ||
		receiptState(current, entries, statuses) !== "Effective" ||
		!current.fkDepositID;
	const redirected = useRef(false);
	useEffect(() => {
		if (!problem || redirected.current) return;
		redirected.current = true;
		toast.error(msg("MSG_TRU_E08"));
		onDone({ saved: false });
	}, [problem, onDone]);

	const [receiptId, setReceiptId] = useState<Key | null>(entryId || null);
	const [direction, setDirection] = useState("increase");
	const [amounts, setAmounts] = useState<Record<string, number>>({});
	const [reason, setReason] = useState("");
	const [errors, setErrors] = useState<FieldErrorRef[]>([]);
	const [errorText, setErrorText] = useState<Record<string, string>>({});

	const receipt = entries.find((e) => e.id === String(receiptId ?? ""));
	const clientName = (() => {
		const c = clients.find((x) => x.id === (current?.fkClientID ?? ""));
		return c
			? c.FirstName
				? `${c.Lastname}, ${c.FirstName}`
				: c.Lastname
			: "";
	})();

	const receiptOptions = useMemo(
		() =>
			entries
				.filter(
					(e) =>
						e.fkClientID === current?.fkClientID &&
						entryCode(e, statuses) === "trust-receipt" &&
						e.fkDepositID &&
						receiptState(e, entries, statuses) === "Effective",
				)
				.map((e) => ({
					id: e.id,
					label: `#${e.ReceiptNumber ?? ""} · ${clientName} · ${formatMoney(effectiveAmounts(e, entries, entryTickets, statuses).total)}`,
				})),
		[entries, entryTickets, statuses, current, clientName],
	);

	const eff = receipt
		? effectiveAmounts(receipt, entries, entryTickets, statuses)
		: undefined;
	const rows: Row[] = eff
		? [...eff.byTicket.entries()].map(([id, amount]) => ({
				id,
				pot: tickets.find((t) => t.id === id)?.POT ?? id,
				current: amount,
			}))
		: [];
	const sign = direction === "increase" ? 1 : -1;
	const invalid = (field: string) => errors.some((e) => e.field === field);

	const submit = () => {
		if (!receipt || !eff) return;
		const refs: FieldErrorRef[] = [];
		const text: Record<string, string> = {};
		const add = (field: string, label: string, message?: string) => {
			refs.push({ field, label });
			if (message) text[field] = message;
		};
		const adj = rows
			.map((r) => ({ ...r, amount: amounts[r.id] ?? 0 }))
			.filter((r) => r.amount !== 0);
		if (adj.some((r) => r.amount < 0) || adj.length === 0)
			add(F.tickets, "Tickets", msg("MSG_GLOBAL_E23"));
		else if (
			sign < 0 &&
			adj.some((r) => Math.round((r.current - r.amount) * 100) <= 0)
		)
			add(F.tickets, "Tickets", msg("MSG_TRU_E23"));
		if (!reason.trim()) add(F.reason, "Reason");
		const today = localDate();
		const accountRecord = getBankAccount(receipt.fkBankAccountID);
		const last = accountRecord
			? lastReconciledDate(accountRecord, closed)
			: undefined;
		if (last && today <= last) {
			const [head = "", , tail = ""] = MESSAGE_PARTS.MSG_GLOBAL_E27 ?? [];
			add(F.receipt, "Receipt", `${head} ${formatDate(last)}${tail}`);
		}
		const total = adj.reduce((s, r) => s + r.amount, 0);
		const entryTmp: TrustEntry = {
			id: "tmp-adjust",
			fkClientID: receipt.fkClientID,
			fkClientTrustTransactionStatusID:
				statuses.find((s) => s.SystemCode === "trust-adjustment")?.id ??
				"cts-0007",
			fkBankAccountID: receipt.fkBankAccountID,
			TimeStamp: today,
			Credit: sign > 0 ? total : 0,
			Debit: sign < 0 ? total : 0,
			fkDepositID: receipt.fkDepositID,
			fkReversedEntryID: receipt.id,
			ynCleared: false,
		};
		if (refs.length === 0 && sign < 0) {
			const short = check(
				{
					entries: [entryTmp],
					lines: adj.map((r) => ({
						fkClientTrustTransactionID: "tmp-adjust",
						fkTicketID: r.id,
						Amount: r.amount,
					})),
				},
				adj.map((r) => r.id),
			)[0];
			if (short) add(F.tickets, "Tickets", formatShortage(short));
		}
		setErrors(refs);
		setErrorText(text);
		if (refs.length) return;

		const userId = session?.id ?? "";
		const now = new Date();
		const saved = createClientTrustTransaction({
			fkClientID: receipt.fkClientID,
			fkClientTrustTransactionStatusID:
				entryTmp.fkClientTrustTransactionStatusID,
			fkBankAccountID: receipt.fkBankAccountID,
			fkOfficeReceivingPaymentID: receipt.fkOfficeReceivingPaymentID,
			DateTimeStamp: `${today}T${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}:00`,
			TimeStamp: today,
			Credit: entryTmp.Credit,
			Debit: entryTmp.Debit,
			fkDepositID: receipt.fkDepositID,
			fkReversedEntryID: receipt.id,
			Reason: reason.trim(),
			ynCleared: false,
			ynClearedByDeposit: false,
			fkUserID: userId,
		});
		for (const r of adj)
			createClientTrustTransactionTickets({
				fkClientTrustTransactionID: saved.id,
				fkTicketID: r.id,
				Amount: r.amount,
			});
		logAudit({
			entity: "ClientTrustTransaction",
			recordId: receipt.id,
			action: "Updated",
			field: "Amount",
			oldValue: eff.total,
			newValue: eff.total + sign * total,
			reason: reason.trim(),
			userId,
		});
		toast.success("Adjustment recorded");
		onDone({ saved: true });
	};

	const columns: Column<Row>[] = [
		{
			id: "ticket",
			name: "Ticket",
			width: 136,
			isRowHeader: true,
			render: (r) => <Mono>{r.pot}</Mono>,
		},
		{
			id: "current",
			name: "Current",
			width: 128,
			align: "right",
			render: (r) => <MoneyCell value={r.current} />,
		},
		{
			id: "adjustment",
			name: "Adjustment",
			width: 160,
			align: "right",
			render: (r) => (
				<NumberField
					className="[&>div:first-child]:sr-only"
					data-testid={`input-trust-accounting-adjust-amount-${r.id}`}
					formatOptions={CAD}
					isInvalid={invalid(F.tickets)}
					label={`Adjustment for ${r.pot}`}
					onChange={(v) =>
						setAmounts((a) => ({ ...a, [r.id]: Number.isNaN(v) ? 0 : v }))
					}
					placeholder="$0.00"
					value={amounts[r.id] ?? Number.NaN}
				/>
			),
		},
		{
			id: "after",
			name: "After",
			width: 128,
			align: "right",
			render: (r) => (
				<MoneyCell value={r.current + sign * Math.max(amounts[r.id] ?? 0, 0)} />
			),
		},
	];

	return (
		<FormDialog
			errors={errors}
			isOpen
			onOpenChange={(open) => {
				if (!open) onDone({ saved: false });
			}}
			onSubmit={submit}
			slug={SLUG}
			submitLabel="Save"
			title={`Adjust Receipt: Receipt ${current?.ReceiptNumber ?? ""}`}
		>
			<FormSection title="Adjustment">
				<FieldSpan span={6}>
					<Select
						data-testid={F.receipt}
						error={errorText[F.receipt]}
						isInvalid={invalid(F.receipt)}
						isRequired
						label="Receipt"
						onChange={(k) => {
							setReceiptId(k);
							setAmounts({});
						}}
						options={receiptOptions}
						value={receiptId}
					/>
				</FieldSpan>
				<FieldSpan span={6}>
					<RadioGroup
						data-testid={F.direction}
						isRequired
						label="Direction"
						onChange={setDirection}
						value={direction}
					>
						<Radio data-testid={`${F.direction}-increase`} value="increase">
							Increase
						</Radio>
						<Radio data-testid={`${F.direction}-decrease`} value="decrease">
							Decrease
						</Radio>
					</RadioGroup>
				</FieldSpan>
				<FieldSpan span={6}>
					<DataTable
						aria-label="Tickets"
						columns={columns}
						data-testid={F.tickets}
						dependencies={[amounts, direction, errors]}
						getRowId={(r) => r.id}
						rowDataAttrs={(r) => ({
							"data-row": "adjust-ticket",
							"data-pot": r.pot,
						})}
						rows={rows}
					/>
					{errorText[F.tickets] ? (
						<p className="text-caption text-danger mt-2 font-medium">
							{errorText[F.tickets]}
						</p>
					) : null}
				</FieldSpan>
				<FieldSpan span={6}>
					<TextField
						data-testid={F.reason}
						error={errorText[F.reason]}
						isInvalid={invalid(F.reason)}
						isRequired
						label="Reason"
						maxLength={250}
						multiline
						onChange={setReason}
						value={reason}
					/>
				</FieldSpan>
			</FormSection>
		</FormDialog>
	);
}
