"use client";

import { parseDate } from "@internationalized/date";
import { useSearchParams } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { logAudit } from "@/entities/audit-entry";
import { getBankAccount, useBankAccounts } from "@/entities/bank-account";
import { useBankAccountReconcileds } from "@/entities/bank-account-reconciled";
import { useBankTypes } from "@/entities/bank-type";
import { useCases } from "@/entities/case";
import { useClients } from "@/entities/client";
import {
	ClientTrustTransactionCreditCardTypeLabels,
	ClientTrustTransactionCreditCardTypeValues,
	createClientTrustTransaction,
	updateClientTrustTransaction,
	useClientTrustTransactions,
} from "@/entities/client-trust-transaction";
import { useClientTrustTransactionStatuses } from "@/entities/client-trust-transaction-status";
import {
	createClientTrustTransactionTickets,
	useClientTrustTransactionTickets,
} from "@/entities/client-trust-transaction-tickets";
import { createDepositTrust } from "@/entities/deposit-trust";
import { createDepositTrustLine } from "@/entities/deposit-trust-line";
import { issueNumber } from "@/entities/number-sequence";
import { useOffices } from "@/entities/office";
import { usePaymentTypes } from "@/entities/payment-type";
import { allSnapShots, createSnapShot } from "@/entities/snap-shot";
import { useTickets } from "@/entities/ticket";
import { useUsers } from "@/entities/user";
import { formatDate, formatMoney, localDate } from "@/shared/lib/format";
import { MESSAGE_PARTS, msg } from "@/shared/lib/messages";
import { lastReconciledDate } from "@/shared/lib/reconcile";
import { useSession } from "@/shared/lib/session";
import {
	effectiveAmounts,
	entryCode,
	receiptState,
} from "@/shared/lib/trust-balance";
import { useDialogParam } from "@/shared/lib/use-dialog-param";
import {
	CAD,
	type Column,
	ComboBox,
	DataTable,
	DatePicker,
	type DateValue,
	EmptyState,
	type FieldErrorRef,
	FieldSpan,
	FormDialog,
	FormSection,
	type Key,
	MoneyCell,
	Mono,
	NumberField,
	ReadOnlyField,
	Select,
	type SelectOption,
	TextField,
	toast,
} from "@/shared/ui";

const SLUG = "trust-accounting-receipt";
const CLEAR = ["client", "ticket", "case", "entry", "returnTo"];

/** Default trust account of an office (BR-FIRM-17, fake): cards and debit go to the card account. */
const OFFICE_ACCOUNT: Record<string, string> = {
	"off-0001": "bka-0003",
	"off-0002": "bka-0005",
	"off-0003": "bka-0006",
};
const CARD_ACCOUNT = "bka-0004";

const F = {
	client: "input-trust-accounting-receipt-client",
	type: "select-trust-accounting-receipt-payment-type",
	date: "input-trust-accounting-receipt-date",
	account: "select-trust-accounting-receipt-trust-account",
	card: "select-trust-accounting-receipt-card-type",
	office: "select-trust-accounting-receipt-office",
	tickets: "tbl-trust-accounting-receipt-tickets",
};

interface TicketLine {
	id: string;
	pot: string;
	fileNumber: number | undefined;
}

export interface ReceiptDialogResult {
	/** True when a receipt was created or edited. */
	saved: boolean;
}

export interface TrustAccountingReceiptDialogProps {
	/** Called after Save or Cancel (also Esc and the close button). The page closes the dialog or navigates
	 *  (`returnTo`, Client or Case screen): the dialog never closes itself. */
	onDone: (result: ReceiptDialogResult) => void;
}

/** Trust Payment (SCR-TRU-01, REQ-TRU-01, 02): receive money into trust and split it over the client's tickets;
 *  `&entry=<id>` (ROLE-ADMIN) edits the three description fields. Open with `?dialog=trust-accounting-receipt`
 *  plus `&client=<id>` or `&ticket=<id>`. */
export function TrustAccountingReceiptDialog({
	onDone,
}: TrustAccountingReceiptDialogProps) {
	const dialog = useDialogParam(SLUG, { clear: CLEAR });
	if (!dialog.isOpen) return null;
	return <ReceiptForm onDone={onDone} />;
}

function ReceiptForm({ onDone }: TrustAccountingReceiptDialogProps) {
	const params = useSearchParams();
	const session = useSession();
	const role = session?.role;
	const entryId = params?.get("entry") ?? undefined;
	const clientParam = params?.get("client") ?? undefined;
	const ticketParam = params?.get("ticket") ?? undefined;

	const users = useUsers();
	const clients = useClients();
	const tickets = useTickets();
	const cases = useCases();
	const paymentTypes = usePaymentTypes();
	const bankAccounts = useBankAccounts();
	const bankTypes = useBankTypes();
	const offices = useOffices();
	const closed = useBankAccountReconcileds();
	const entries = useClientTrustTransactions();
	const entryTickets = useClientTrustTransactionTickets();
	const statuses = useClientTrustTransactionStatuses();

	// ── Edit mode (ROLE-ADMIN, one Effective receipt not yet on a deposit) ──────────────────────
	const editing = entryId ? entries.find((e) => e.id === entryId) : undefined;
	const editProblem = useMemo(() => {
		if (!entryId) return undefined;
		if (!editing || role !== "ROLE-ADMIN") return "MSG_TRU_E08" as const;
		if (entryCode(editing, statuses) !== "trust-receipt")
			return "MSG_TRU_E08" as const;
		if (receiptState(editing, entries, statuses) !== "Effective")
			return "MSG_TRU_E08" as const;
		if (editing.fkDepositID) return "MSG_GLOBAL_E06" as const;
		return undefined;
	}, [entryId, editing, role, statuses, entries]);
	const redirected = useRef(false);
	useEffect(() => {
		if (!editProblem || redirected.current) return;
		redirected.current = true;
		toast.error(msg(editProblem));
		onDone({ saved: false });
	}, [editProblem, onDone]);

	// ── Context: client and ticket ──────────────────────────────────────────────────────────────
	const ticketCtx = tickets.find((t) => t.id === ticketParam);
	const fixedClientId =
		editing?.fkClientID ?? clientParam ?? ticketCtx?.fkClientID;
	const [pickedClient, setPickedClient] = useState<Key | null>(null);
	const clientId = fixedClientId ?? (pickedClient ? String(pickedClient) : "");
	const client = clients.find((c) => c.id === clientId);
	const clientLabel = client
		? client.FirstName
			? `${client.Lastname}, ${client.FirstName}`
			: client.Lastname
		: "";

	const clientOptions = useMemo<SelectOption[]>(
		() =>
			clients
				.filter((c) => !c.ynDeleted)
				.map((c) => ({
					id: c.id,
					label: c.FirstName ? `${c.Lastname}, ${c.FirstName}` : c.Lastname,
				}))
				.sort((a, b) => a.label.localeCompare(b.label)),
		[clients],
	);

	const ticketLines = useMemo<TicketLine[]>(() => {
		if (!clientId) return [];
		return tickets
			.filter((t) => t.fkClientID === clientId && !t.ynDeleted)
			.sort(
				(a, b) =>
					Number(b.id === ticketParam) - Number(a.id === ticketParam) ||
					a.POT.localeCompare(b.POT),
			)
			.map((t) => ({
				id: t.id,
				pot: t.POT,
				fileNumber: cases.find((c) => c.id === t.fkTicketFileNumberID)
					?.FileNumber,
			}));
	}, [clientId, tickets, cases, ticketParam]);

	// ── Lists ───────────────────────────────────────────────────────────────────────────────────
	const typeOptions = useMemo<SelectOption[]>(
		() =>
			paymentTypes
				.filter((p) => !p.ynRefund && p.ynIsActive && !p.ynDeleted)
				.map((p) => ({ id: p.id, label: p.Description })),
		[paymentTypes],
	);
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
	const cardOptions: SelectOption[] =
		ClientTrustTransactionCreditCardTypeValues.map((v) => ({
			id: v,
			label: ClientTrustTransactionCreditCardTypeLabels[v],
		}));

	// ── Form state ──────────────────────────────────────────────────────────────────────────────
	const userOffice = users.find((u) => u.id === session?.id)?.fkOfficeID;
	const [type, setType] = useState<Key | null>(null);
	const [date, setDate] = useState<DateValue | null>(parseDate(localDate()));
	const [account, setAccount] = useState<Key | null>(null);
	const [office, setOffice] = useState<Key | null>(userOffice ?? null);
	const [card, setCard] = useState<Key | null>(null);
	const [receivedFrom, setReceivedFrom] = useState(
		editing?.PaymentReceivedFrom ?? "",
	);
	const [nameOnCheque, setNameOnCheque] = useState(editing?.NameOnCheque ?? "");
	const [chequeNumber, setChequeNumber] = useState(editing?.ChequeNumber ?? "");
	const [amounts, setAmounts] = useState<Record<string, number>>({});
	const [errors, setErrors] = useState<FieldErrorRef[]>([]);
	const [errorText, setErrorText] = useState<Record<string, string>>({});
	const [isPending, setPending] = useState(false);

	const typeRecord = paymentTypes.find((p) => p.id === String(type ?? ""));
	const typeCode = typeRecord?.SystemCode;
	const isCard = typeCode === "credit_card";
	const defaultAccount =
		typeCode === "credit_card" || typeCode === "debit"
			? CARD_ACCOUNT
			: OFFICE_ACCOUNT[String(office ?? "")];
	const accountId = account ? String(account) : (defaultAccount ?? "");

	const total =
		Math.round(
			Object.values(amounts).reduce((s, v) => s + Math.max(v, 0), 0) * 100,
		) / 100;
	const invalid = (field: string) => errors.some((e) => e.field === field);

	const effective = editing
		? effectiveAmounts(editing, entries, entryTickets, statuses)
		: undefined;

	// ── Save ────────────────────────────────────────────────────────────────────────────────────
	const submit = () => {
		if (editing) {
			saveEdit();
			return;
		}
		const refs: FieldErrorRef[] = [];
		const text: Record<string, string> = {};
		const add = (field: string, label: string, message?: string) => {
			refs.push({ field, label });
			if (message) text[field] = message;
		};
		if (!fixedClientId && !clientId) add(F.client, "Client");
		if (!type) add(F.type, "Payment Type", msg("MSG_TRU_E02"));
		const dateText = date?.toString() ?? "";
		const accountRecord = accountId ? getBankAccount(accountId) : undefined;
		const last = accountRecord
			? lastReconciledDate(accountRecord, closed)
			: undefined;
		if (!date) add(F.date, "Date");
		else if (dateText > localDate() && typeCode !== "cheque")
			add(F.date, "Date", msg("MSG_GLOBAL_E29"));
		else if (last && dateText <= last) {
			const [head = "", , tail = ""] = MESSAGE_PARTS.MSG_GLOBAL_E27 ?? [];
			add(F.date, "Date", `${head} ${formatDate(last)}${tail}`);
		}
		if (!accountId) add(F.account, "Trust Account");
		if (isCard && !card) add(F.card, "Card Type");
		if (!office) add(F.office, "Office");
		const values = Object.values(amounts);
		if (values.some((v) => v < 0))
			add(F.tickets, "Tickets", msg("MSG_GLOBAL_E23"));
		else if (!values.some((v) => v > 0))
			add(F.tickets, "Tickets", msg("MSG_TRU_E01"));
		setErrors(refs);
		setErrorText(text);
		if (refs.length) return;

		const receiptNumber = issueNumber("receipt");
		const depositNumber =
			typeCode === "e_transfer" ? issueNumber("deposit-slip") : undefined;
		if (
			receiptNumber === undefined ||
			(typeCode === "e_transfer" && depositNumber === undefined)
		) {
			toast.error(msg("MSG_GLOBAL_E15"));
			return;
		}
		setPending(true);
		const now = new Date();
		const stamp = `${localDate(now)}T${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}:00`;
		const time = stamp.slice(11, 16);
		const userId = session?.id ?? "";
		const nextFile = Math.max(0, ...allSnapShots().map((s) => s.FileName)) + 1;
		const snap = createSnapShot({
			FileName: nextFile,
			FileNameFull: `trust-receipt-${receiptNumber}.pdf`,
			ReportName: `Trust Receipt ${receiptNumber}`,
			ReportCode: "trust-receipt",
			DateCreated: localDate(now),
			TimeCreated: time,
			ynIsPDF: true,
			ynArchived: false,
			fkUserID: userId,
			ynDeleted: false,
		});
		const accountKey = accountId;
		const officeKey = String(office);
		const lines = ticketLines.filter((l) => (amounts[l.id] ?? 0) > 0);

		let depositId: string | undefined;
		if (typeCode === "e_transfer" && depositNumber !== undefined) {
			const depSnap = createSnapShot({
				FileName: nextFile + 1,
				FileNameFull: `deposit-slip-${depositNumber}.pdf`,
				ReportName: `Deposit Slip ${depositNumber}`,
				ReportCode: "deposit-slip",
				DateCreated: localDate(now),
				TimeCreated: time,
				ynIsPDF: true,
				ynArchived: false,
				fkUserID: userId,
				ynDeleted: false,
			});
			depositId = createDepositTrust({
				DepositNumber: depositNumber,
				DepositKind: "trust-etransfer",
				fkOfficeID: officeKey,
				fkBankAccountID: accountKey,
				Date: dateText,
				DateRecorded: stamp,
				CashAmount: 0,
				ChequeAmount: 0,
				VisaAmount: 0,
				McAmount: 0,
				AmexAmount: 0,
				DebitAmount: 0,
				OtherAmount: total,
				CoinAmt: 0,
				Num5: 0,
				Num10: 0,
				Num20: 0,
				Num50: 0,
				Num100: 0,
				fkSnapshotID: depSnap.id,
				fkUserID: userId,
			}).id;
		}

		const entry = createClientTrustTransaction({
			fkClientID: clientId,
			fkClientTrustTransactionStatusID:
				statuses.find((s) => s.SystemCode === "trust-receipt")?.id ??
				"cts-0001",
			fkBankAccountID: accountKey,
			fkOfficeReceivingPaymentID: officeKey,
			DateTimeStamp: stamp,
			TimeStamp: dateText,
			Credit: total,
			Debit: 0,
			fkPaymentTypeID: String(type),
			...(isCard && card
				? {
						CreditCardType: String(
							card,
						) as (typeof ClientTrustTransactionCreditCardTypeValues)[number],
					}
				: {}),
			...(receivedFrom.trim()
				? { PaymentReceivedFrom: receivedFrom.trim() }
				: {}),
			...(nameOnCheque.trim() ? { NameOnCheque: nameOnCheque.trim() } : {}),
			...(chequeNumber.trim() ? { ChequeNumber: chequeNumber.trim() } : {}),
			...(depositId ? { fkDepositID: depositId } : {}),
			ynCleared: false,
			ynClearedByDeposit: false,
			fkUserID: userId,
			ReceiptNumber: receiptNumber,
			fkSnapshotID: snap.id,
		});
		for (const l of lines)
			createClientTrustTransactionTickets({
				fkClientTrustTransactionID: entry.id,
				fkTicketID: l.id,
				Amount: amounts[l.id] ?? 0,
			});
		if (depositId)
			createDepositTrustLine({
				fkDepositTrustID: depositId,
				fkClientTrustTransactionID: entry.id,
				fkPaymentTypeID: String(type),
				Amount: total,
				Client: clientLabel,
			});
		logAudit({
			entity: "ClientTrustTransaction",
			recordId: entry.id,
			action: "Created",
			userId,
		});
		toast.success(`Receipt ${receiptNumber} recorded`);
		setPending(false);
		onDone({ saved: true });
	};

	const saveEdit = () => {
		if (!editing) return;
		const userId = session?.id ?? "";
		const next = {
			PaymentReceivedFrom: receivedFrom.trim() || undefined,
			NameOnCheque: nameOnCheque.trim() || undefined,
			ChequeNumber: chequeNumber.trim() || undefined,
		};
		updateClientTrustTransaction(editing.id, next);
		for (const [field, key] of [
			["PaymentReceivedFrom", "PaymentReceivedFrom"],
			["NameOnCheque", "NameOnCheque"],
			["ChequeNumber", "ChequeNumber"],
		] as const) {
			if ((editing[key] ?? "") !== (next[key] ?? ""))
				logAudit({
					entity: "ClientTrustTransaction",
					recordId: editing.id,
					action: "Updated",
					field,
					oldValue: editing[key],
					newValue: next[key],
					userId,
				});
		}
		toast.success("Receipt saved");
		onDone({ saved: true });
	};

	// ── Ticket table ────────────────────────────────────────────────────────────────────────────
	const columns: Column<TicketLine>[] = [
		{
			id: "offence",
			name: "Offence #",
			width: 144,
			isRowHeader: true,
			render: (l) => <Mono>{l.pot}</Mono>,
		},
		{
			id: "case-file",
			name: "Case File #",
			render: (l) => <Mono>{l.fileNumber ?? ""}</Mono>,
		},
		{
			id: "amount",
			name: "Amount",
			width: 176,
			align: "right",
			render: (l) =>
				editing ? (
					<MoneyCell value={effective?.byTicket.get(l.id)} />
				) : (
					<NumberField
						className="[&>div:first-child]:sr-only"
						data-testid={`input-trust-accounting-receipt-amount-${l.id}`}
						formatOptions={CAD}
						isInvalid={invalid(F.tickets)}
						label={`Amount for ${l.pot}`}
						onChange={(v) =>
							setAmounts((a) => ({ ...a, [l.id]: Number.isNaN(v) ? 0 : v }))
						}
						placeholder="$0.00"
						value={amounts[l.id] ?? Number.NaN}
					/>
				),
		},
	];
	const editLines = editing
		? ticketLines.filter((l) => effective?.byTicket.has(l.id))
		: ticketLines;

	const title = editing
		? `Edit Trust Receipt ${editing.ReceiptNumber ?? ""}: ${clientLabel}`
		: clientLabel
			? `Trust Payment: ${clientLabel}`
			: "Trust Payment";
	const typeLabel = typeOptions.find(
		(o) => o.id === editing?.fkPaymentTypeID,
	)?.label;

	return (
		<FormDialog
			errors={errors}
			isOpen
			isPending={isPending}
			onOpenChange={(open) => {
				if (!open) onDone({ saved: false });
			}}
			onSubmit={submit}
			slug={SLUG}
			submitLabel="Save"
			title={title}
		>
			<FormSection title="Receipt">
				{!editing && !fixedClientId ? (
					<FieldSpan span={6}>
						<ComboBox
							data-testid={F.client}
							error={errorText[F.client]}
							isInvalid={invalid(F.client)}
							isRequired
							label="Client"
							onSelectionChange={(k) => {
								setPickedClient(k);
								setAmounts({});
							}}
							options={clientOptions}
							placeholder="Search by client"
							selectedKey={pickedClient}
						/>
					</FieldSpan>
				) : null}
				{editing ? (
					<>
						<FieldSpan span={2}>
							<ReadOnlyField label="Payment Type">{typeLabel}</ReadOnlyField>
						</FieldSpan>
						<FieldSpan span={2}>
							<ReadOnlyField label="Date">
								{formatDate(editing.TimeStamp)}
							</ReadOnlyField>
						</FieldSpan>
						<FieldSpan span={2}>
							<ReadOnlyField label="Trust Account">
								{
									accountOptions.find((a) => a.id === editing.fkBankAccountID)
										?.label
								}
							</ReadOnlyField>
						</FieldSpan>
					</>
				) : (
					<>
						<FieldSpan span={2}>
							<Select
								data-testid={F.type}
								error={errorText[F.type]}
								isInvalid={invalid(F.type)}
								isRequired
								label="Payment Type"
								onChange={(k) => {
									setType(k);
									setCard(null);
									setAccount(null);
								}}
								options={typeOptions}
								value={type}
							/>
						</FieldSpan>
						<FieldSpan span={2}>
							<DatePicker
								data-testid={F.date}
								error={errorText[F.date]}
								isInvalid={invalid(F.date)}
								isRequired
								label="Date"
								onChange={setDate}
								value={date}
							/>
						</FieldSpan>
						<FieldSpan span={2}>
							<Select
								data-testid={F.account}
								error={errorText[F.account]}
								isInvalid={invalid(F.account)}
								isRequired
								label="Trust Account"
								onChange={setAccount}
								options={accountOptions}
								value={accountId || null}
							/>
						</FieldSpan>
					</>
				)}
				<FieldSpan span={2}>
					<TextField
						data-testid="input-trust-accounting-receipt-received-from"
						label="Received From"
						maxLength={50}
						onChange={setReceivedFrom}
						value={receivedFrom}
					/>
				</FieldSpan>
				<FieldSpan span={2}>
					<TextField
						data-testid="input-trust-accounting-receipt-name-on-cheque"
						label="Name on Cheque"
						maxLength={50}
						onChange={setNameOnCheque}
						value={nameOnCheque}
					/>
				</FieldSpan>
				<FieldSpan span={2}>
					<TextField
						data-testid="input-trust-accounting-receipt-cheque-number"
						label="Cheque #"
						maxLength={50}
						onChange={setChequeNumber}
						value={chequeNumber}
					/>
				</FieldSpan>
				{editing ? (
					<>
						<FieldSpan span={2}>
							<ReadOnlyField label="Card Type">
								{editing.CreditCardType
									? ClientTrustTransactionCreditCardTypeLabels[
											editing.CreditCardType
										]
									: "Only for credit card payments."}
							</ReadOnlyField>
						</FieldSpan>
						<FieldSpan span={2}>
							<ReadOnlyField label="Office">
								{
									officeOptions.find(
										(o) => o.id === editing.fkOfficeReceivingPaymentID,
									)?.label
								}
							</ReadOnlyField>
						</FieldSpan>
					</>
				) : (
					<>
						<FieldSpan span={2}>
							<Select
								data-testid={F.card}
								description={
									isCard ? undefined : "Only for credit card payments."
								}
								error={errorText[F.card]}
								isDisabled={!isCard}
								isInvalid={invalid(F.card)}
								isRequired={isCard}
								label="Card Type"
								onChange={setCard}
								options={cardOptions}
								value={isCard ? card : null}
							/>
						</FieldSpan>
						<FieldSpan span={2}>
							<Select
								data-testid={F.office}
								error={errorText[F.office]}
								isInvalid={invalid(F.office)}
								isRequired
								label="Office"
								onChange={(k) => {
									setOffice(k);
									setAccount(null);
								}}
								options={officeOptions}
								value={office}
							/>
						</FieldSpan>
					</>
				)}
			</FormSection>
			<FormSection title="Tickets">
				<FieldSpan span={6}>
					<p
						className="text-body text-fg mb-2 text-right tabular-nums"
						data-testid="trust-accounting-receipt-total"
					>
						<span className="text-fg-muted">Total: </span>
						<span className="font-semibold">
							{formatMoney(editing ? (effective?.total ?? 0) : total)}
						</span>
					</p>
					<DataTable
						aria-label="Tickets"
						columns={columns}
						data-testid={F.tickets}
						dependencies={[amounts, errors]}
						empty={
							<EmptyState
								className="py-8"
								data-testid="trust-accounting-receipt-tickets-empty"
								title={
									clientId
										? "This client has no tickets. Create a ticket in Cases first."
										: "Choose a client to see its tickets."
								}
							/>
						}
						getRowId={(l) => l.id}
						rowDataAttrs={(l) => ({
							"data-row": "receipt-ticket",
							"data-pot": l.pot,
						})}
						rows={editLines}
					/>
					{errorText[F.tickets] ? (
						<p className="text-caption text-danger mt-2 font-medium">
							{errorText[F.tickets]}
						</p>
					) : null}
					{editing ? (
						<p className="text-caption text-fg-muted mt-1 text-right">
							Only the payer, cheque name and cheque number can be edited.
						</p>
					) : null}
				</FieldSpan>
			</FormSection>
		</FormDialog>
	);
}
