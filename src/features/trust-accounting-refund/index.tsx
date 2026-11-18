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
import { createClientTrustTransactionTickets } from "@/entities/client-trust-transaction-tickets";
import { createClientTrustTransfer } from "@/entities/client-trust-transfer";
import { useClientTrustTransferTypes } from "@/entities/client-trust-transfer-type";
import { issueNumber } from "@/entities/number-sequence";
import { useOffices } from "@/entities/office";
import { allSnapShots, createSnapShot } from "@/entities/snap-shot";
import { useTickets } from "@/entities/ticket";
import { useUsers } from "@/entities/user";
import { formatMoney, localDate } from "@/shared/lib/format";
import { msg } from "@/shared/lib/messages";
import { useSession } from "@/shared/lib/session";
import type {
	TicketTrust,
	TrustEntry,
	TrustEntryTicket,
} from "@/shared/lib/trust-balance";
import { useDialogParam } from "@/shared/lib/use-dialog-param";
import {
	CAD,
	ComboBox,
	ConfirmDialog,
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

const SLUG = "trust-accounting-refund";
const OFFICE_ACCOUNT: Record<string, string> = {
	"off-0001": "bka-0003",
	"off-0002": "bka-0005",
	"off-0003": "bka-0006",
};
const F = {
	ticket: "input-trust-accounting-refund-ticket",
	amount: "input-trust-accounting-refund-amount",
	account: "select-trust-accounting-refund-trust-account",
	method: "select-trust-accounting-refund-method",
	recipient: "input-trust-accounting-refund-recipient",
	office: "select-trust-accounting-refund-office",
};

export interface RefundShortage {
	ticketId: string;
	available: number;
	requested: number;
	short: number;
}

export interface TrustAccountingRefundDialogProps {
	onDone: (result: { saved: boolean }) => void;
	/** Balances of every ticket (`useTrustBalances` of trust-accounting-core). */
	balances: Map<string, TicketTrust>;
	check: (
		add: { entries: TrustEntry[]; lines: TrustEntryTicket[] },
		ticketIds: string[],
	) => RefundShortage[];
	formatShortage: (s: RefundShortage) => string;
}

/** Refund from Trust (SCR-TRU-05, REQ-TRU-07): give a ticket's available trust money back to the client.
 *  `?dialog=trust-accounting-refund`, optionally `&ticket=<id>`. */
export function TrustAccountingRefundDialog(
	props: TrustAccountingRefundDialogProps,
) {
	const dialog = useDialogParam(SLUG, { clear: ["ticket"] });
	if (!dialog.isOpen) return null;
	return <RefundForm {...props} />;
}

function RefundForm({
	onDone,
	balances,
	check,
	formatShortage,
}: TrustAccountingRefundDialogProps) {
	const params = useSearchParams();
	const session = useSession();
	const users = useUsers();
	const tickets = useTickets();
	const clients = useClients();
	const offices = useOffices();
	const entries = useClientTrustTransactions();
	const statuses = useClientTrustTransactionStatuses();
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
	const ticketOptions = useMemo<SelectOption[]>(
		() =>
			tickets
				.filter((t) => !t.ynDeleted && (balances.get(t.id)?.available ?? 0) > 0)
				.map((t) => ({
					id: t.id,
					label: `${t.POT} · ${clientName(t.fkClientID)}`,
					hint: `Available ${formatMoney(balances.get(t.id)?.available ?? 0)}`,
				})),
		[tickets, balances, clientName],
	);
	const [ticketKey, setTicketKey] = useState<Key | null>(
		ticketOptions.some((o) => o.id === params?.get("ticket"))
			? (params?.get("ticket") ?? null)
			: null,
	);
	const ticket = tickets.find((t) => t.id === String(ticketKey ?? ""));
	const [amount, setAmount] = useState(Number.NaN);
	const [account, setAccount] = useState<Key | null>(null);
	const [method, setMethod] = useState<Key | null>(null);
	const [chequeNumber, setChequeNumber] = useState("");
	const [recipientEdit, setRecipientEdit] = useState<string | null>(null);
	const [office, setOffice] = useState<Key | null>(userOffice ?? null);
	const [errors, setErrors] = useState<FieldErrorRef[]>([]);
	const [errorText, setErrorText] = useState<Record<string, string>>({});
	const [confirm, setConfirm] = useState(false);

	const recipient =
		recipientEdit ?? (ticket ? clientName(ticket.fkClientID) : "");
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
	const methodOptions = types
		.filter((t) => t.SystemCode !== "trust-internal")
		.map((t) => ({ id: t.id, label: t.Description }));
	const officeOptions = offices
		.filter((o) => o.ynIsActive && !o.ynDeleted)
		.map((o) => ({ id: o.id, label: o.OfficeName }));
	const book = entries
		.filter((e) => e.fkBankAccountID === accountId)
		.reduce((s, e) => s + e.Credit - e.Debit, 0);
	const available = ticket ? (balances.get(ticket.id)?.available ?? 0) : 0;
	const invalid = (field: string) => errors.some((e) => e.field === field);

	const validate = (): boolean => {
		const refs: FieldErrorRef[] = [];
		const text: Record<string, string> = {};
		const add = (field: string, label: string, message?: string) => {
			refs.push({ field, label });
			if (message) text[field] = message;
		};
		if (!ticket) add(F.ticket, "Ticket", msg("MSG_TRU_E03"));
		if (Number.isNaN(amount) || amount <= 0)
			add(F.amount, "Amount", msg("MSG_GLOBAL_E23"));
		if (!accountId) add(F.account, "Trust Account");
		if (!method) add(F.method, "Payment Method");
		if (!recipient.trim()) add(F.recipient, "Recipient");
		if (!office) add(F.office, "Office");
		if (ticket && amount > 0 && refs.length === 0) {
			const short = check(
				{
					entries: [
						{
							id: "tmp-refund",
							fkClientID: ticket.fkClientID,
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
							fkClientTrustTransactionID: "tmp-refund",
							fkTicketID: ticket.id,
							Amount: amount,
						},
					],
				},
				[ticket.id],
			)[0];
			if (short) add(F.amount, "Amount", formatShortage(short));
		}
		setErrors(refs);
		setErrorText(text);
		return refs.length === 0;
	};

	const submit = () => {
		if (!validate()) return;
		if (book - amount < 0) setConfirm(true);
		else save();
	};

	const save = () => {
		if (!ticket) return;
		const voucher = issueNumber("trust-disbursement");
		if (voucher === undefined) {
			toast.error(msg("MSG_GLOBAL_E15"));
			return;
		}
		const userId = session?.id ?? "";
		const now = new Date();
		const today = localDate(now);
		const snap = createSnapShot({
			FileName: Math.max(0, ...allSnapShots().map((s) => s.FileName)) + 1,
			FileNameFull: `trust-disbursement-${voucher}.pdf`,
			ReportName: `Trust Disbursement ${voucher}`,
			ReportCode: "trust-disbursement",
			DateCreated: today,
			TimeCreated: `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`,
			ynIsPDF: true,
			ynArchived: false,
			fkUserID: userId,
			ynDeleted: false,
		});
		const transfer = createClientTrustTransfer({
			Purpose: "trust-refund",
			VoucherNumber: voucher,
			Date: today,
			fkOfficeID: String(office),
			fkTrustBankAccountID: accountId,
			TotalAmount: amount,
			RecipientName: recipient.trim(),
			...(chequeNumber.trim() ? { ChequeNumber: chequeNumber.trim() } : {}),
			fkClientTrustTransferTypeID: String(method),
			fkUserID: userId,
			fkSnapshotID: snap.id,
		});
		const entry = createClientTrustTransaction({
			fkClientID: ticket.fkClientID,
			fkClientTrustTransactionStatusID:
				statuses.find((s) => s.SystemCode === "trust-payout")?.id ?? "cts-0002",
			fkBankAccountID: accountId,
			fkOfficeReceivingPaymentID: String(office),
			DateTimeStamp: `${today}T${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}:00`,
			TimeStamp: today,
			Credit: 0,
			Debit: amount,
			fkClientTrustTransferID: transfer.id,
			ynCleared: false,
			ynClearedByDeposit: false,
			fkUserID: userId,
		});
		createClientTrustTransactionTickets({
			fkClientTrustTransactionID: entry.id,
			fkTicketID: ticket.id,
			Amount: amount,
		});
		logAudit({
			entity: "ClientTrustTransfer",
			recordId: transfer.id,
			action: "Created",
			userId,
		});
		toast.success(`Refund voucher ${voucher} issued`);
		onDone({ saved: true });
	};

	return (
		<>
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
					ticket ? `Refund from Trust: ${ticket.POT}` : "Refund from Trust"
				}
			>
				<FormSection title="Refund">
					<FieldSpan span={6}>
						<ComboBox
							data-testid={F.ticket}
							description={
								ticketOptions.length === 0
									? "No offence has available trust funds."
									: ticket
										? `Available balance: ${formatMoney(available)}`
										: undefined
							}
							error={errorText[F.ticket]}
							isInvalid={invalid(F.ticket)}
							isRequired
							label="Ticket"
							onSelectionChange={setTicketKey}
							options={ticketOptions}
							selectedKey={ticketKey}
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
					<FieldSpan span={3}>
						<Select
							data-testid={F.method}
							error={errorText[F.method]}
							isInvalid={invalid(F.method)}
							isRequired
							label="Payment Method"
							onChange={setMethod}
							options={methodOptions}
							value={method}
						/>
					</FieldSpan>
					<FieldSpan span={3}>
						<TextField
							data-testid="input-trust-accounting-refund-cheque-number"
							label="Cheque #"
							maxLength={50}
							onChange={setChequeNumber}
							value={chequeNumber}
						/>
					</FieldSpan>
					<FieldSpan span={6}>
						<TextField
							data-testid={F.recipient}
							error={errorText[F.recipient]}
							isInvalid={invalid(F.recipient)}
							isRequired
							label="Recipient"
							maxLength={100}
							onChange={setRecipientEdit}
							value={recipient}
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
				</FormSection>
			</FormDialog>
			<ConfirmDialog
				confirmLabel="Continue"
				data-testid="dlg-trust-accounting-refund-negative"
				isOpen={confirm}
				message={msg("MSG_TRU_W03")}
				onConfirm={() => {
					setConfirm(false);
					save();
				}}
				onOpenChange={setConfirm}
				title="Trust Account Will Be Negative"
			/>
		</>
	);
}
