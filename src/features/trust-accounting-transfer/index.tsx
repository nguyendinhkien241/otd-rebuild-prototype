"use client";

import { useSearchParams } from "next/navigation";
import { useCallback, useMemo, useState } from "react";
import { logAudit } from "@/entities/audit-entry";
import { useBankAccounts } from "@/entities/bank-account";
import { useBankTypes } from "@/entities/bank-type";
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
import {
	createClientTrustTransfer,
	useClientTrustTransfers,
} from "@/entities/client-trust-transfer";
import { useClientTrustTransferTypes } from "@/entities/client-trust-transfer-type";
import { issueNumber } from "@/entities/number-sequence";
import { useOffices } from "@/entities/office";
import { allSnapShots, createSnapShot } from "@/entities/snap-shot";
import { useTickets } from "@/entities/ticket";
import { useUsers } from "@/entities/user";
import { formatMoney, localDate } from "@/shared/lib/format";
import { msg } from "@/shared/lib/messages";
import { useSession } from "@/shared/lib/session";
import {
	effectiveAmounts,
	entryCode,
	receiptState,
	type TicketTrust,
	type TrustEntry,
	type TrustEntryTicket,
} from "@/shared/lib/trust-balance";
import { useDialogParam } from "@/shared/lib/use-dialog-param";
import {
	CAD,
	ComboBox,
	type FieldErrorRef,
	FieldSpan,
	FormDialog,
	FormSection,
	type Key,
	NumberField,
	Select,
	type SelectOption,
	TextField,
	toast,
} from "@/shared/ui";

const SLUG = "trust-accounting-transfer";
const OFFICE_ACCOUNT: Record<string, string> = {
	"off-0001": "bka-0003",
	"off-0002": "bka-0005",
	"off-0003": "bka-0006",
};
const NONE = "none";
const F = {
	source: "input-trust-accounting-transfer-source",
	receiving: "input-trust-accounting-transfer-receiving",
	amount: "input-trust-accounting-transfer-amount",
	reason: "input-trust-accounting-transfer-reason",
	office: "select-trust-accounting-transfer-office",
	account: "select-trust-accounting-transfer-trust-account",
	correct: "select-trust-accounting-transfer-correct-receipt",
};

export interface TransferShortage {
	ticketId: string;
	available: number;
	requested: number;
	short: number;
}

export interface TrustAccountingTransferDialogProps {
	onDone: (result: { saved: boolean }) => void;
	balances: Map<string, TicketTrust>;
	check: (
		add: { entries: TrustEntry[]; lines: TrustEntryTicket[] },
		ticketIds: string[],
	) => TransferShortage[];
	formatShortage: (s: TransferShortage) => string;
}

/** Transfer Between Tickets (SCR-TRU-06, REQ-TRU-08): move trust money from one ticket to another, or correct a receipt
 *  that was entered on the wrong ticket. `?dialog=trust-accounting-transfer`, optionally `&ticket=<source>`. */
export function TrustAccountingTransferDialog(
	props: TrustAccountingTransferDialogProps,
) {
	const dialog = useDialogParam(SLUG, { clear: ["ticket"] });
	if (!dialog.isOpen) return null;
	return <TransferForm {...props} />;
}

function TransferForm({
	onDone,
	balances,
	check,
	formatShortage,
}: TrustAccountingTransferDialogProps) {
	const params = useSearchParams();
	const session = useSession();
	const users = useUsers();
	const tickets = useTickets();
	const clients = useClients();
	const offices = useOffices();
	const entries = useClientTrustTransactions();
	const entryTickets = useClientTrustTransactionTickets();
	const statuses = useClientTrustTransactionStatuses();
	const transfers = useClientTrustTransfers();
	const types = useClientTrustTransferTypes();
	const bankAccounts = useBankAccounts();
	const bankTypes = useBankTypes();

	const clientName = useCallback(
		(id: string) => {
			const c = clients.find((x) => x.id === id);
			return c
				? c.FirstName
					? `${c.Lastname}, ${c.FirstName}`
					: c.Lastname
				: "";
		},
		[clients],
	);
	const userOffice = users.find((u) => u.id === session?.id)?.fkOfficeID;

	const liveTickets = useMemo(
		() => tickets.filter((t) => !t.ynDeleted),
		[tickets],
	);
	const sourceOptions = useMemo<SelectOption[]>(
		() =>
			liveTickets
				.filter((t) => (balances.get(t.id)?.available ?? 0) > 0)
				.map((t) => ({
					id: t.id,
					label: `${t.POT} · ${clientName(t.fkClientID)}`,
					hint: `Available ${formatMoney(balances.get(t.id)?.available ?? 0)}`,
				})),
		[liveTickets, balances, clientName],
	);
	const receivingOptions = useMemo<SelectOption[]>(
		() =>
			liveTickets.map((t) => ({
				id: t.id,
				label: `${t.POT} · ${clientName(t.fkClientID)}`,
			})),
		[liveTickets, clientName],
	);

	const [source, setSource] = useState<Key | null>(
		sourceOptions.some((o) => o.id === params?.get("ticket"))
			? (params?.get("ticket") ?? null)
			: null,
	);
	const [receiving, setReceiving] = useState<Key | null>(null);
	const [amount, setAmount] = useState(Number.NaN);
	const [reason, setReason] = useState("");
	const [office, setOffice] = useState<Key | null>(userOffice ?? null);
	const [account, setAccount] = useState<Key | null>(null);
	const [correct, setCorrect] = useState<Key | null>(NONE);
	const [errors, setErrors] = useState<FieldErrorRef[]>([]);
	const [errorText, setErrorText] = useState<Record<string, string>>({});

	const sourceId = source ? String(source) : "";
	const sourceTicket = tickets.find((t) => t.id === sourceId);
	const receivingTicket = tickets.find((t) => t.id === String(receiving ?? ""));
	const accountId = account
		? String(account)
		: (OFFICE_ACCOUNT[String(office ?? "")] ?? "");
	const trustTypeIds = new Set(
		bankTypes.filter((b) => b.SystemCode === "trust").map((b) => b.id),
	);
	const accountOptions = bankAccounts
		.filter(
			(a) => trustTypeIds.has(a.fkBankTypeID) && a.ynIsActive && !a.ynDeleted,
		)
		.map((a) => ({ id: a.id, label: a.AccountName }));
	const officeOptions = offices
		.filter((o) => o.ynIsActive && !o.ynDeleted)
		.map((o) => ({ id: o.id, label: o.OfficeName }));
	const book = entries
		.filter((e) => e.fkBankAccountID === accountId)
		.reduce((s, e) => s + e.Credit - e.Debit, 0);

	// Effective receipts with a line on the source ticket, and what of each can still be corrected there.
	const correctable = useMemo(() => {
		if (!sourceId) return [];
		return entries
			.filter(
				(e) =>
					entryCode(e, statuses) === "trust-receipt" &&
					receiptState(e, entries, statuses) === "Effective",
			)
			.map((e) => {
				const onSource =
					effectiveAmounts(e, entries, entryTickets, statuses).byTicket.get(
						sourceId,
					) ?? 0;
				const corrected = transfers
					.filter((t) => t.fkCorrectsEntryID === e.id)
					.flatMap((t) =>
						entries.filter(
							(p) =>
								p.fkClientTrustTransferID === t.id &&
								entryCode(p, statuses) === "trust-payout",
						),
					)
					.flatMap((p) =>
						entryTickets.filter(
							(l) =>
								l.fkClientTrustTransactionID === p.id &&
								l.fkTicketID === sourceId,
						),
					)
					.reduce((s, l) => s + l.Amount, 0);
				return { entry: e, remaining: onSource - corrected, onSource };
			})
			.filter((r) => r.onSource > 0);
	}, [entries, entryTickets, statuses, transfers, sourceId]);
	const correctOptions: SelectOption[] = [
		{ id: NONE, label: "None" },
		...correctable.map((r) => ({
			id: r.entry.id,
			label: `#${r.entry.ReceiptNumber ?? ""} · ${clientName(r.entry.fkClientID)}`,
			hint: `${formatMoney(r.remaining)} left to correct`,
		})),
	];
	const corrected = correctable.find((r) => r.entry.id === String(correct));
	const invalid = (field: string) => errors.some((e) => e.field === field);

	const validate = (): boolean => {
		const refs: FieldErrorRef[] = [];
		const text: Record<string, string> = {};
		const add = (field: string, label: string, message?: string) => {
			refs.push({ field, label });
			if (message) text[field] = message;
		};
		if (!sourceTicket) add(F.source, "Source Ticket", msg("MSG_TRU_E18"));
		if (!receivingTicket)
			add(F.receiving, "Receiving Ticket", msg("MSG_TRU_E18"));
		else if (sourceTicket && receivingTicket.id === sourceTicket.id)
			add(F.receiving, "Receiving Ticket", msg("MSG_TRU_E16"));
		if (Number.isNaN(amount) || amount <= 0)
			add(F.amount, "Amount", msg("MSG_GLOBAL_E23"));
		if (!reason.trim()) add(F.reason, "Reason");
		if (!office) add(F.office, "Office");
		if (!accountId) add(F.account, "Trust Account");
		if (String(correct) !== NONE) {
			if (!corrected) add(F.correct, "Receipt to Correct", msg("MSG_TRU_E08"));
			else if (amount > corrected.remaining)
				add(F.amount, "Amount", msg("MSG_TRU_E22"));
		}
		if (sourceTicket && amount > 0 && refs.length === 0) {
			const short = check(
				{
					entries: [
						{
							id: "tmp-transfer",
							fkClientID: sourceTicket.fkClientID,
							fkClientTrustTransactionStatusID:
								statuses.find((s) => s.SystemCode === "trust-payout")?.id ??
								"cts-0002",
							fkBankAccountID: accountId,
							TimeStamp: localDate(),
							Credit: 0,
							Debit: amount,
							ynCleared: false,
						},
					],
					lines: [
						{
							fkClientTrustTransactionID: "tmp-transfer",
							fkTicketID: sourceTicket.id,
							Amount: amount,
						},
					],
				},
				[sourceTicket.id],
			)[0];
			if (short) add(F.amount, "Amount", formatShortage(short));
		}
		setErrors(refs);
		setErrorText(text);
		return refs.length === 0;
	};

	const submit = () => {
		if (!validate()) return;
		// the money stays in the same trust account (payout and transfer-in net to zero): no negative-balance check
		save();
	};

	const save = () => {
		if (!sourceTicket || !receivingTicket) return;
		const voucher = issueNumber("trust-disbursement");
		if (voucher === undefined) {
			toast.error(msg("MSG_GLOBAL_E15"));
			return;
		}
		const userId = session?.id ?? "";
		const now = new Date();
		const today = localDate(now);
		const stamp = `${today}T${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}:00`;
		const snap = createSnapShot({
			FileName: Math.max(0, ...allSnapShots().map((s) => s.FileName)) + 1,
			FileNameFull: `trust-disbursement-${voucher}.pdf`,
			ReportName: `Trust Disbursement ${voucher}`,
			ReportCode: "trust-disbursement",
			DateCreated: today,
			TimeCreated: stamp.slice(11, 16),
			ynIsPDF: true,
			ynArchived: false,
			fkUserID: userId,
			ynDeleted: false,
		});
		const internal = types.find((t) => t.SystemCode === "trust-internal");
		const transfer = createClientTrustTransfer({
			Purpose: "trust-transfer",
			VoucherNumber: voucher,
			Date: today,
			fkOfficeID: String(office),
			fkTrustBankAccountID: accountId,
			TotalAmount: amount,
			RecipientName: clientName(receivingTicket.fkClientID),
			fkClientTrustTransferTypeID: internal?.id ?? "ctr-0004",
			Reason: reason.trim(),
			...(corrected ? { fkCorrectsEntryID: corrected.entry.id } : {}),
			fkUserID: userId,
			fkSnapshotID: snap.id,
		});
		const base = {
			fkBankAccountID: accountId,
			fkOfficeReceivingPaymentID: String(office),
			DateTimeStamp: stamp,
			TimeStamp: today,
			fkClientTrustTransferID: transfer.id,
			ynCleared: false,
			ynClearedByDeposit: false,
			fkUserID: userId,
		};
		const out = createClientTrustTransaction({
			...base,
			fkClientID: sourceTicket.fkClientID,
			fkClientTrustTransactionStatusID:
				statuses.find((s) => s.SystemCode === "trust-payout")?.id ?? "cts-0002",
			Credit: 0,
			Debit: amount,
		});
		createClientTrustTransactionTickets({
			fkClientTrustTransactionID: out.id,
			fkTicketID: sourceTicket.id,
			Amount: amount,
		});
		const inn = createClientTrustTransaction({
			...base,
			fkClientID: receivingTicket.fkClientID,
			fkClientTrustTransactionStatusID:
				statuses.find((s) => s.SystemCode === "trust-transfer-in")?.id ??
				"cts-0003",
			Credit: amount,
			Debit: 0,
		});
		createClientTrustTransactionTickets({
			fkClientTrustTransactionID: inn.id,
			fkTicketID: receivingTicket.id,
			Amount: amount,
		});
		logAudit({
			entity: "ClientTrustTransfer",
			recordId: transfer.id,
			action: "Created",
			reason: reason.trim(),
			userId,
		});
		toast.success("Transfer recorded");
		onDone({ saved: true });
	};

	return (
		<FormDialog
			errors={errors}
			isOpen
			onOpenChange={(open) => {
				if (!open) onDone({ saved: false });
			}}
			onSubmit={submit}
			size="md"
			slug={SLUG}
			submitLabel="Save"
			title={
				sourceTicket
					? `Transfer Between Tickets: ${sourceTicket.POT}`
					: "Transfer Between Tickets"
			}
		>
			<FormSection title="Transfer">
				<FieldSpan span={6}>
					<ComboBox
						data-testid={F.source}
						description={
							sourceTicket
								? `Available balance: ${formatMoney(balances.get(sourceTicket.id)?.available ?? 0)}`
								: undefined
						}
						error={errorText[F.source]}
						isInvalid={invalid(F.source)}
						isRequired
						label="Source Ticket"
						onSelectionChange={(k) => {
							setSource(k);
							setCorrect(NONE);
						}}
						options={sourceOptions}
						selectedKey={source}
					/>
				</FieldSpan>
				<FieldSpan span={6}>
					<ComboBox
						data-testid={F.receiving}
						error={errorText[F.receiving]}
						isInvalid={invalid(F.receiving)}
						isRequired
						label="Receiving Ticket"
						onSelectionChange={setReceiving}
						options={receivingOptions}
						selectedKey={receiving}
					/>
				</FieldSpan>
				<FieldSpan span={3}>
					<NumberField
						data-testid={F.amount}
						error={errorText[F.amount]}
						formatOptions={CAD}
						isInvalid={invalid(F.amount)}
						isRequired
						label="Amount"
						onChange={setAmount}
						value={amount}
					/>
				</FieldSpan>
				<FieldSpan span={3}>
					<TextField
						data-testid={F.reason}
						error={errorText[F.reason]}
						isInvalid={invalid(F.reason)}
						isRequired
						label="Reason"
						maxLength={250}
						onChange={setReason}
						value={reason}
					/>
				</FieldSpan>
				<FieldSpan span={3}>
					<Select
						data-testid={F.office}
						error={errorText[F.office]}
						isInvalid={invalid(F.office)}
						isRequired
						label="Office"
						onChange={setOffice}
						options={officeOptions}
						value={office}
					/>
				</FieldSpan>
				<FieldSpan span={3}>
					<Select
						data-testid={F.account}
						description={`Book balance: ${formatMoney(book)}`}
						error={errorText[F.account]}
						isInvalid={invalid(F.account)}
						isRequired
						label="Trust Account"
						onChange={setAccount}
						options={accountOptions}
						value={accountId || null}
					/>
				</FieldSpan>
				<FieldSpan span={6}>
					<Select
						data-testid={F.correct}
						description={
							corrected
								? `Left to correct on the source ticket: ${formatMoney(corrected.remaining)}`
								: undefined
						}
						error={errorText[F.correct]}
						isInvalid={invalid(F.correct)}
						label="Receipt to Correct"
						onChange={setCorrect}
						options={correctOptions}
						value={correct}
					/>
				</FieldSpan>
			</FormSection>
		</FormDialog>
	);
}
