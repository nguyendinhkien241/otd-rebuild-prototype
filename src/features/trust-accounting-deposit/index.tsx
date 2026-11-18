"use client";

import { parseDate } from "@internationalized/date";
import { useMemo, useState } from "react";
import { logAudit } from "@/entities/audit-entry";
import { getBankAccount, useBankAccounts } from "@/entities/bank-account";
import { useBankAccountReconcileds } from "@/entities/bank-account-reconciled";
import { useBankTypes } from "@/entities/bank-type";
import { useClients } from "@/entities/client";
import {
	updateClientTrustTransaction,
	useClientTrustTransactions,
} from "@/entities/client-trust-transaction";
import { useClientTrustTransactionStatuses } from "@/entities/client-trust-transaction-status";
import { useClientTrustTransactionTickets } from "@/entities/client-trust-transaction-tickets";
import { createDepositTrust } from "@/entities/deposit-trust";
import { createDepositTrustLine } from "@/entities/deposit-trust-line";
import { issueNumber } from "@/entities/number-sequence";
import { useOffices } from "@/entities/office";
import { usePaymentTypes } from "@/entities/payment-type";
import { useProgramSettings } from "@/entities/program-settings";
import { allSnapShots, createSnapShot } from "@/entities/snap-shot";
import { useUsers } from "@/entities/user";
import { formatMoney, localDate } from "@/shared/lib/format";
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
	ConfirmDialog,
	DataTable,
	DateCell,
	DatePicker,
	type DateValue,
	EmptyState,
	type FieldErrorRef,
	FieldSpan,
	FormDialog,
	FormSection,
	type Key,
	MoneyCell,
	NumberField,
	Select,
	type Selection,
	toast,
} from "@/shared/ui";

const SLUG = "trust-accounting-deposit";
const OFFICE_ACCOUNT: Record<string, string> = {
	"off-0001": "bka-0003",
	"off-0002": "bka-0005",
	"off-0003": "bka-0006",
};
const F = {
	type: "select-trust-accounting-deposit-type",
	account: "select-trust-accounting-deposit-account",
	office: "select-trust-accounting-deposit-office",
	date: "input-trust-accounting-deposit-date",
	available: "tbl-trust-accounting-deposit-available",
	coin: "input-trust-accounting-deposit-coin-amount",
};
const NOTES = [5, 10, 20, 50, 100] as const;

export interface TrustAccountingDepositDialogProps {
	onDone: (result: { saved: boolean }) => void;
}

interface Waiting {
	id: string;
	date: string;
	client: string;
	type: string;
	chequeNumber: string;
	amount: number;
	code: string | undefined;
	card: string | undefined;
	isCheque: boolean;
	payer: string;
}

const cents = (n: number) => Math.round(n * 100) / 100;

/** Trust Deposit (SCR-TRU-03, REQ-TRU-03): put trust receipts that are still waiting on one deposit slip.
 *  `?dialog=trust-accounting-deposit` (ROLE-ADMIN). */
export function TrustAccountingDepositDialog(
	props: TrustAccountingDepositDialogProps,
) {
	const dialog = useDialogParam(SLUG, { clear: [] });
	const role = useSession()?.role;
	if (!dialog.isOpen || role !== "ROLE-ADMIN") return null;
	return <DepositForm {...props} />;
}

function DepositForm({ onDone }: TrustAccountingDepositDialogProps) {
	const session = useSession();
	const users = useUsers();
	const clients = useClients();
	const offices = useOffices();
	const entries = useClientTrustTransactions();
	const entryTickets = useClientTrustTransactionTickets();
	const statuses = useClientTrustTransactionStatuses();
	const paymentTypes = usePaymentTypes();
	const bankAccounts = useBankAccounts();
	const bankTypes = useBankTypes();
	const closed = useBankAccountReconcileds();
	const [settings] = useProgramSettings();

	const userOffice = users.find((u) => u.id === session?.id)?.fkOfficeID;
	const [kind, setKind] = useState<Key | null>("trust-cash-cheque");
	const [office, setOffice] = useState<Key | null>(userOffice ?? null);
	const [account, setAccount] = useState<Key | null>(null);
	const [date, setDate] = useState<DateValue | null>(parseDate(localDate()));
	const [selected, setSelected] = useState<Set<string>>(new Set());
	const [notes, setNotes] = useState<Record<number, number>>({});
	const [coin, setCoin] = useState(Number.NaN);
	const [pending, setPending] = useState<Waiting | null>(null);
	const [errors, setErrors] = useState<FieldErrorRef[]>([]);
	const [errorText, setErrorText] = useState<Record<string, string>>({});

	const accountId = account
		? String(account)
		: (OFFICE_ACCOUNT[String(office ?? "")] ?? "");
	const isCash = kind === "trust-cash-cheque";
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

	// Receipts waiting: Effective, not on a deposit, same account and office, type fits the slip (e-transfer is deposited on its own).
	const waiting = useMemo<Waiting[]>(() => {
		const out: Waiting[] = [];
		for (const e of entries) {
			if (entryCode(e, statuses) !== "trust-receipt" || e.fkDepositID) continue;
			if (receiptState(e, entries, statuses) !== "Effective") continue;
			if (e.fkBankAccountID !== accountId) continue;
			if (e.fkOfficeReceivingPaymentID !== String(office ?? "")) continue;
			const pt = paymentTypes.find((p) => p.id === e.fkPaymentTypeID);
			const code = pt?.SystemCode;
			if (code === "e_transfer") continue;
			const cardSide = code === "credit_card" || code === "debit";
			if (cardSide === isCash) continue;
			const c = clients.find((x) => x.id === e.fkClientID);
			out.push({
				id: e.id,
				date: e.TimeStamp,
				client: c
					? c.FirstName
						? `${c.Lastname}, ${c.FirstName}`
						: c.Lastname
					: "",
				type: pt?.Description ?? "",
				chequeNumber: e.ChequeNumber ?? "",
				amount: effectiveAmounts(e, entries, entryTickets, statuses).total,
				code,
				card: e.CreditCardType,
				isCheque: !cardSide && code !== "cash",
				payer: e.PaymentReceivedFrom ?? "",
			});
		}
		return out.sort((a, b) => a.date.localeCompare(b.date));
	}, [
		entries,
		entryTickets,
		statuses,
		paymentTypes,
		clients,
		accountId,
		office,
		isCash,
	]);

	const chosen = waiting.filter((w) => selected.has(w.id));
	const sum = (f: (w: Waiting) => boolean) =>
		cents(chosen.filter(f).reduce((s, w) => s + w.amount, 0));
	const cash = sum((w) => w.code === "cash");
	const cheque = sum((w) => w.isCheque);
	const visa = sum((w) => w.code === "credit_card" && w.card === "visa");
	const mc = sum((w) => w.code === "credit_card" && w.card === "mc");
	const amex = sum((w) => w.code === "credit_card" && w.card === "amex");
	const debit = sum((w) => w.code === "debit");
	const total = cents(cash + cheque + visa + mc + amex + debit);
	const fee = cents(
		(visa * (settings?.VisaPercent ?? 0) +
			mc * (settings?.MCPercent ?? 0) +
			amex * (settings?.AmexPercent ?? 0)) /
			100,
	);
	const noteSum = NOTES.reduce((s, n) => s + n * (notes[n] ?? 0), 0);
	const invalid = (field: string) => errors.some((e) => e.field === field);

	const submit = () => {
		const refs: FieldErrorRef[] = [];
		const text: Record<string, string> = {};
		const add = (field: string, label: string, message?: string) => {
			refs.push({ field, label });
			if (message) text[field] = message;
		};
		if (!kind) add(F.type, "Deposit Type");
		if (!accountId) add(F.account, "Account");
		if (!office) add(F.office, "Office");
		const day = date?.toString() ?? "";
		const accountRecord = accountId ? getBankAccount(accountId) : undefined;
		const last = accountRecord
			? lastReconciledDate(accountRecord, closed)
			: undefined;
		if (!date) add(F.date, "Date");
		else if (day > localDate()) add(F.date, "Date", msg("MSG_GLOBAL_E29"));
		else if (last && day <= last) add(F.date, "Date", msg("MSG_TRU_E04"));
		if (chosen.length === 0)
			add(F.available, "Available Cheques and Cash", msg("MSG_GLOBAL_E20"));
		else if (
			isCash &&
			cash > 0 &&
			cents(noteSum + (Number.isNaN(coin) ? 0 : coin)) !== cash
		)
			add(F.coin, "Coin Amount", msg("MSG_GLOBAL_E19"));
		setErrors(refs);
		setErrorText(text);
		if (refs.length) return;

		const depositNumber = issueNumber("deposit-slip");
		if (depositNumber === undefined) {
			toast.error(msg("MSG_GLOBAL_E15"));
			return;
		}
		const userId = session?.id ?? "";
		const now = new Date();
		const hhmm = `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
		const snap = createSnapShot({
			FileName: Math.max(0, ...allSnapShots().map((s) => s.FileName)) + 1,
			FileNameFull: `deposit-slip-${depositNumber}.pdf`,
			ReportName: `Deposit Slip ${depositNumber}`,
			ReportCode: "deposit-slip",
			DateCreated: localDate(now),
			TimeCreated: hhmm,
			ynIsPDF: true,
			ynArchived: false,
			fkUserID: userId,
			ynDeleted: false,
		});
		const withCash = isCash && cash > 0;
		const dep = createDepositTrust({
			DepositNumber: depositNumber,
			DepositKind: isCash ? "trust-cash-cheque" : "trust-card-debit",
			fkOfficeID: String(office),
			fkBankAccountID: accountId,
			Date: day,
			DateRecorded: `${localDate(now)}T${hhmm}:00`,
			CashAmount: cash,
			ChequeAmount: cheque,
			VisaAmount: visa,
			McAmount: mc,
			AmexAmount: amex,
			DebitAmount: debit,
			OtherAmount: 0,
			CoinAmt: withCash && !Number.isNaN(coin) ? coin : 0,
			Num5: withCash ? (notes[5] ?? 0) : 0,
			Num10: withCash ? (notes[10] ?? 0) : 0,
			Num20: withCash ? (notes[20] ?? 0) : 0,
			Num50: withCash ? (notes[50] ?? 0) : 0,
			Num100: withCash ? (notes[100] ?? 0) : 0,
			fkSnapshotID: snap.id,
			fkUserID: userId,
		});
		for (const w of chosen) {
			const e = entries.find((x) => x.id === w.id);
			createDepositTrustLine({
				fkDepositTrustID: dep.id,
				fkClientTrustTransactionID: w.id,
				fkPaymentTypeID: e?.fkPaymentTypeID ?? "",
				Amount: w.amount,
				Client: w.client,
			});
			updateClientTrustTransaction(w.id, { fkDepositID: dep.id });
		}
		logAudit({
			entity: "DepositTrust",
			recordId: dep.id,
			action: "Created",
			userId,
		});
		toast.success(`Deposit ${depositNumber} issued`);
		onDone({ saved: true });
	};

	const onSelect = (keys: Selection) => {
		const next =
			keys === "all"
				? new Set(waiting.map((w) => w.id))
				: new Set([...keys].map(String));
		// a cheque dated in the future needs a yes before it joins the slip (MSG_GLOBAL_C01)
		const added = waiting.find(
			(w) =>
				next.has(w.id) &&
				!selected.has(w.id) &&
				w.isCheque &&
				w.date > localDate(),
		);
		if (added) {
			next.delete(added.id);
			setPending(added);
		}
		setSelected(next);
	};

	const columns: Column<Waiting>[] = [
		{
			id: "date",
			name: "Date",
			width: 136,
			render: (w) => <DateCell value={w.date} />,
		},
		{
			id: "client",
			name: "Client",
			isRowHeader: true,
			wrap: true,
			render: (w) => w.client,
		},
		{ id: "type", name: "Payment Type", wrap: true, render: (w) => w.type },
		{
			id: "cheque",
			name: "Cheque #",
			width: 120,
			render: (w) => w.chequeNumber,
		},
		{
			id: "amount",
			name: "Amount",
			width: 128,
			align: "right",
			render: (w) => <MoneyCell value={w.amount} />,
		},
	];
	const [c01Head = "", , c01Tail = ""] = MESSAGE_PARTS.MSG_GLOBAL_C01 ?? [];

	return (
		<>
			<FormDialog
				errors={errors}
				isOpen
				onOpenChange={(open) => {
					if (!open) onDone({ saved: false });
				}}
				onSubmit={submit}
				slug={SLUG}
				submitLabel="Create Deposit"
				title={
					accountOptions.find((a) => a.id === accountId)
						? `Trust Deposit: ${accountOptions.find((a) => a.id === accountId)?.label}`
						: "Trust Deposit"
				}
			>
				<FormSection title="Deposit">
					<FieldSpan span={3}>
						<Select
							data-testid={F.type}
							error={errorText[F.type]}
							isInvalid={invalid(F.type)}
							isRequired
							label="Deposit Type"
							onChange={(k) => {
								setKind(k);
								setSelected(new Set());
							}}
							options={[
								{ id: "trust-cash-cheque", label: "Cash/Cheque" },
								{ id: "trust-card-debit", label: "Card/Debit" },
							]}
							value={kind}
						/>
					</FieldSpan>
					<FieldSpan span={3}>
						<Select
							data-testid={F.account}
							error={errorText[F.account]}
							isInvalid={invalid(F.account)}
							isRequired
							label="Account"
							onChange={(k) => {
								setAccount(k);
								setSelected(new Set());
							}}
							options={accountOptions}
							value={accountId || null}
						/>
					</FieldSpan>
					<FieldSpan span={3}>
						<Select
							data-testid={F.office}
							error={errorText[F.office]}
							isInvalid={invalid(F.office)}
							isRequired
							label="Office"
							onChange={(k) => {
								setOffice(k);
								setAccount(null);
								setSelected(new Set());
							}}
							options={officeOptions}
							value={office}
						/>
					</FieldSpan>
					<FieldSpan span={3}>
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
				</FormSection>
				<FormSection title="Available Cheques and Cash">
					<FieldSpan span={6}>
						<DataTable
							aria-label="Available Cheques and Cash"
							columns={columns}
							data-testid={F.available}
							dependencies={[selected]}
							empty={
								<EmptyState
									className="py-8"
									data-testid="trust-accounting-deposit-available-empty"
									title="No trust receipts are waiting for this account and office."
								/>
							}
							getRowId={(w) => w.id}
							onSelectionChange={onSelect}
							rowDataAttrs={(w) => ({
								"data-row": "trust-receipt",
								"data-receipt-number": w.id,
							})}
							rows={waiting}
							selectedKeys={selected}
							selectionMode="multiple"
						/>
						{errorText[F.available] ? (
							<p className="text-caption text-danger mt-2 font-medium">
								{errorText[F.available]}
							</p>
						) : null}
					</FieldSpan>
				</FormSection>
				{isCash ? (
					<FormSection title="Cash Breakdown">
						{NOTES.map((n) => (
							<FieldSpan key={n} span={2}>
								<NumberField
									data-testid={`input-trust-accounting-deposit-num-${n}`}
									label={`$${n}`}
									minValue={0}
									onChange={(v) =>
										setNotes((x) => ({ ...x, [n]: Number.isNaN(v) ? 0 : v }))
									}
									value={notes[n] ?? Number.NaN}
								/>
							</FieldSpan>
						))}
						<FieldSpan span={2}>
							<NumberField
								data-testid={F.coin}
								error={errorText[F.coin]}
								formatOptions={CAD}
								isInvalid={invalid(F.coin)}
								label="Coin Amount"
								minValue={0}
								onChange={setCoin}
								value={coin}
							/>
						</FieldSpan>
					</FormSection>
				) : null}
				<dl
					className="border-line text-body mt-6 flex flex-wrap items-baseline gap-x-8 gap-y-1 border-t pt-4 tabular-nums"
					data-testid="pnl-trust-accounting-deposit-totals"
				>
					{[
						["Cash", cash],
						["Cheque", cheque],
						["Visa", visa],
						["M/C", mc],
						["Amex", amex],
						["Debit", debit],
					]
						.filter(([, v]) => Number(v) > 0)
						.map(([label, v]) => (
							<div className="flex gap-2" key={String(label)}>
								<dt className="text-fg-muted">{label}</dt>
								<dd>{formatMoney(Number(v))}</dd>
							</div>
						))}
					{!isCash ? (
						<div className="flex gap-2">
							<dt className="text-fg-muted">Total Bank Fee (Trust Account)</dt>
							<dd>{formatMoney(fee)}</dd>
						</div>
					) : null}
					<div className="ml-auto flex gap-2 font-semibold">
						<dt className="text-fg-muted font-normal">Total</dt>
						<dd>{formatMoney(total)}</dd>
					</div>
				</dl>
			</FormDialog>
			<ConfirmDialog
				confirmLabel="Add Cheque"
				data-testid="dlg-trust-accounting-deposit-postdated"
				isOpen={pending !== null}
				message={
					pending
						? `${c01Head}${pending.payer || pending.client}, ${formatMoney(pending.amount)}${c01Tail}`
						: ""
				}
				onConfirm={() => {
					if (pending) setSelected((s) => new Set(s).add(pending.id));
					setPending(null);
				}}
				onOpenChange={(open) => {
					if (!open) setPending(null);
				}}
				title={`Post-dated Cheque ${pending?.chequeNumber ?? ""}`}
			/>
		</>
	);
}
