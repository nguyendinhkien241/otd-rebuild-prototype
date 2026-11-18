"use client";

import { useMemo } from "react";
import { useBankAccounts } from "@/entities/bank-account";
import { useCases } from "@/entities/case";
import { useClients } from "@/entities/client";
import {
	type ClientTrustTransaction,
	useClientTrustTransactions,
} from "@/entities/client-trust-transaction";
import { useClientTrustTransactionStatuses } from "@/entities/client-trust-transaction-status";
import { useClientTrustTransactionTickets } from "@/entities/client-trust-transaction-tickets";
import {
	type ClientTrustTransfer,
	ClientTrustTransferPurposeLabels,
	useClientTrustTransfers,
} from "@/entities/client-trust-transfer";
import {
	ClientTrustTransferTypeSystemCodeLabels,
	useClientTrustTransferTypes,
} from "@/entities/client-trust-transfer-type";
import { useDepositTrusts } from "@/entities/deposit-trust";
import { usePaymentTypes } from "@/entities/payment-type";
import { useTickets } from "@/entities/ticket";
import {
	effectiveAmounts,
	entryCode,
	type ReceiptState,
	receiptState,
	type TransferState,
	transferState,
} from "@/shared/lib/trust-balance";
import { useTrustBalances } from "./use-trust-balances";

/** "Lastname, FirstName" (a business has only a last name). */
function clientName(
	c: { Lastname: string; FirstName?: string } | undefined,
): string {
	if (!c) return "";
	return c.FirstName ? `${c.Lastname}, ${c.FirstName}` : c.Lastname;
}

export interface ReceiptRow {
	id: string;
	entry: ClientTrustTransaction;
	/** Empty for an opening balance. */
	receiptNumber: number | undefined;
	date: string;
	clientId: string;
	client: string;
	ticketIds: string[];
	caseIds: string[];
	/** POT of the tickets, joined with commas. */
	tickets: string;
	type: string;
	/** Effective amount (BR-TRU-10). */
	amount: number;
	depositNumber: number | undefined;
	state: ReceiptState;
	isOpening: boolean;
	/** Snapshot of the NSF entry of a Bounced receipt. */
	bouncedSnapshotId: string | undefined;
	/** The NSF entry that makes a Bounced receipt bounced (Undo NSF points to it). */
	nsfEntryId: string | undefined;
	/** `PaymentType.SystemCode` (NSF is only for cheque, credit_card and debit). */
	paymentCode: string | undefined;
}

/** Trust receipts and opening balances (REQ-TRU-01, 16) with their state and effective amount. */
export function useReceiptRows(): ReceiptRow[] {
	const entries = useClientTrustTransactions();
	const entryTickets = useClientTrustTransactionTickets();
	const statuses = useClientTrustTransactionStatuses();
	const clients = useClients();
	const tickets = useTickets();
	const paymentTypes = usePaymentTypes();
	const deposits = useDepositTrusts();
	return useMemo(() => {
		const clientById = new Map(clients.map((c) => [c.id, c]));
		const ticketById = new Map(tickets.map((t) => [t.id, t]));
		const typeById = new Map(paymentTypes.map((p) => [p.id, p]));
		const depositById = new Map(deposits.map((d) => [d.id, d]));
		const rows: ReceiptRow[] = [];
		for (const entry of entries) {
			const code = entryCode(entry, statuses);
			if (code !== "trust-receipt" && code !== "trust-opening") continue;
			const lines = entryTickets.filter(
				(l) => l.fkClientTrustTransactionID === entry.id,
			);
			const ticketIds = lines.map((l) => l.fkTicketID);
			const nsf = entries.find(
				(e) =>
					e.fkReversedEntryID === entry.id &&
					entryCode(e, statuses) === "trust-nsf" &&
					!entries.some(
						(u) =>
							u.fkReversedEntryID === e.id &&
							entryCode(u, statuses) === "trust-nsf-reversal",
					),
			);
			rows.push({
				id: entry.id,
				entry,
				receiptNumber: entry.ReceiptNumber,
				date: entry.TimeStamp,
				clientId: entry.fkClientID,
				client: clientName(clientById.get(entry.fkClientID)),
				ticketIds,
				caseIds: [
					...new Set(
						ticketIds
							.map((id) => ticketById.get(id)?.fkTicketFileNumberID)
							.filter((id): id is string => Boolean(id)),
					),
				],
				tickets: ticketIds
					.map((id) => ticketById.get(id)?.POT ?? "")
					.filter(Boolean)
					.join(", "),
				type:
					code === "trust-opening"
						? "Opening balance"
						: (typeById.get(entry.fkPaymentTypeID ?? "")?.Description ?? ""),
				amount: effectiveAmounts(entry, entries, entryTickets, statuses).total,
				depositNumber: entry.fkDepositID
					? depositById.get(entry.fkDepositID)?.DepositNumber
					: undefined,
				state: receiptState(entry, entries, statuses),
				isOpening: code === "trust-opening",
				bouncedSnapshotId: nsf?.fkSnapshotID,
				nsfEntryId: nsf?.id,
				paymentCode: typeById.get(entry.fkPaymentTypeID ?? "")?.SystemCode,
			});
		}
		return rows;
	}, [
		entries,
		entryTickets,
		statuses,
		clients,
		tickets,
		paymentTypes,
		deposits,
	]);
}

export interface DisbursementRow {
	id: string;
	transfer: ClientTrustTransfer;
	voucherNumber: number;
	date: string;
	purpose: string;
	recipient: string;
	method: string;
	amount: number;
	account: string;
	state: TransferState;
}

/** Disbursement orders (REQ-TRU-06, 08, 09) with their state. */
export function useDisbursementRows(): DisbursementRow[] {
	const transfers = useClientTrustTransfers();
	const entries = useClientTrustTransactions();
	const statuses = useClientTrustTransactionStatuses();
	const types = useClientTrustTransferTypes();
	const accounts = useBankAccounts();
	return useMemo(() => {
		const typeById = new Map(types.map((t) => [t.id, t]));
		const accountById = new Map(accounts.map((a) => [a.id, a]));
		return transfers.map((transfer) => {
			const type = typeById.get(transfer.fkClientTrustTransferTypeID);
			return {
				id: transfer.id,
				transfer,
				voucherNumber: transfer.VoucherNumber,
				date: transfer.Date,
				purpose: ClientTrustTransferPurposeLabels[transfer.Purpose],
				recipient: transfer.RecipientName,
				method: type
					? ClientTrustTransferTypeSystemCodeLabels[type.SystemCode]
					: "",
				amount: transfer.TotalAmount,
				account:
					accountById.get(transfer.fkTrustBankAccountID)?.AccountName ?? "",
				state: transferState(transfer, entries, statuses),
			};
		});
	}, [transfers, entries, statuses, types, accounts]);
}

export interface BalanceRow {
	id: string;
	ticketId: string;
	pot: string;
	caseId: string;
	clientId: string;
	client: string;
	fileNumber: number | undefined;
	book: number;
	available: number;
	hasUnavailable: boolean;
	isShortfall: boolean;
}

/** Trust balance of every ticket that has trust entries (REQ-TRU-15): book first, lowest at the top. */
export function useBalanceRows(): BalanceRow[] {
	const entryTickets = useClientTrustTransactionTickets();
	const tickets = useTickets();
	const cases = useCases();
	const clients = useClients();
	const balances = useTrustBalances();
	return useMemo(() => {
		const withEntries = new Set(entryTickets.map((l) => l.fkTicketID));
		const clientById = new Map(clients.map((c) => [c.id, c]));
		const caseById = new Map(cases.map((c) => [c.id, c]));
		return tickets
			.filter((t) => !t.ynDeleted && withEntries.has(t.id))
			.map((t) => {
				const b = balances.get(t.id);
				const book = b?.book ?? 0;
				return {
					id: t.id,
					ticketId: t.id,
					pot: t.POT,
					caseId: t.fkTicketFileNumberID,
					clientId: t.fkClientID,
					client: clientName(clientById.get(t.fkClientID)),
					fileNumber: caseById.get(t.fkTicketFileNumberID)?.FileNumber,
					book,
					available: b?.available ?? 0,
					hasUnavailable: b?.hasUnavailable ?? false,
					isShortfall: book < 0,
				};
			});
	}, [entryTickets, tickets, cases, clients, balances]);
}
