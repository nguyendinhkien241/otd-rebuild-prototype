"use client";

import { parseDate } from "@internationalized/date";
import { Plus } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { logAudit } from "@/entities/audit-entry";
import { useBankAccounts } from "@/entities/bank-account";
import { useBankAccountReconcileds } from "@/entities/bank-account-reconciled";
import { useBankTypes } from "@/entities/bank-type";
import { useClients } from "@/entities/client";
import { useClientTrustTransactions } from "@/entities/client-trust-transaction";
import { useClientTrustTransactionStatuses } from "@/entities/client-trust-transaction-status";
import {
	updateClientTrustTransfer,
	useClientTrustTransfers,
} from "@/entities/client-trust-transfer";
import { useClientTrustTransferTypes } from "@/entities/client-trust-transfer-type";
import { createDeposit } from "@/entities/deposit";
import { createDepositLine } from "@/entities/deposit-line";
import { issueNumber } from "@/entities/number-sequence";
import { useOffices } from "@/entities/office";
import { updatePayment, usePayments } from "@/entities/payment";
import { createPaymentCheques } from "@/entities/payment-cheques";
import { usePaymentTypes } from "@/entities/payment-type";
import { useProgramSettings } from "@/entities/program-settings";
import { createSnapShot, openSnapshot } from "@/entities/snap-shot";
import { useUsers } from "@/entities/user";
import { formatDate, formatMoney, localDate } from "@/shared/lib/format";
import { MESSAGE_PARTS, type MessageCode, msg } from "@/shared/lib/messages";
import { lastReconciledDate } from "@/shared/lib/reconcile";
import { useSession } from "@/shared/lib/session";
import { roundHalfEven } from "@/shared/lib/ticket-money";
import { transferState } from "@/shared/lib/trust-balance";
import { useDialogParam } from "@/shared/lib/use-dialog-param";
import {
	Banner,
	Button,
	CAD,
	type Column,
	ConfirmDialog,
	DataField,
	DataTable,
	DatePicker,
	type DateValue,
	type FieldErrorRef,
	FieldSpan,
	FormDialog,
	FormSection,
	type Key,
	MoneyCell,
	NumberField,
	Select,
	type Selection,
	TextField,
	toast,
} from "@/shared/ui";

const SLUG = "payments-deposit";

const F = {
	account: "select-payments-deposit-account",
	office: "select-payments-deposit-office",
	date: "input-payments-deposit-date",
	coin: "input-payments-deposit-coin-amount",
	nums: "input-payments-deposit-num-5",
	otherDescription: "input-payments-deposit-other-description",
	otherAmount: "input-payments-deposit-other-amount",
} as const;

export type DepositDialogKind = "cash-cheque" | "card-debit";

export interface PaymentsDepositDialogProps {
	/** `&kind=cash-cheque` (default) or `card-debit`. */
	kind?: string;
}

function parts(code: MessageCode, values: string[]): string {
	let k = 0;
	return (MESSAGE_PARTS[code] ?? [])
		.map((p) => (p === null ? (values[k++] ?? "") : p))
		.join(" ")
		.replace(/\s+([.,)])/g, "$1")
		.replace(/\(\s+/g, "(");
}

/** Gather receipts into a general deposit slip (SCR-PAY-04, REQ-PAY-07). ROLE-ADMIN.
 *  Opens with `?dialog=payments-deposit&kind=cash-cheque|card-debit` and leaves nothing behind when cancelled. */
export function PaymentsDepositDialog({ kind }: PaymentsDepositDialogProps) {
	const dialog = useDialogParam(SLUG, { clear: ["kind"] });
	const session = useSession();
	if (!dialog.isOpen || session?.role !== "ROLE-ADMIN") return null;
	const k: DepositDialogKind =
		kind === "card-debit" ? "card-debit" : "cash-cheque";
	return <DepositBody key={k} kind={k} onClose={dialog.close} />;
}

interface Available {
	id: string;
	source: "payment" | "trust";
	date: string;
	client: string;
	typeLabel: string;
	chequeDate: string | undefined;
	nameOnCheque: string | undefined;
	amount: number;
	/** Bucket of the deposit totals. */
	bucket: "cash" | "cheque" | "visa" | "mc" | "amex" | "debit";
	paymentTypeId: string;
}

interface Other {
	id: string;
	description: string;
	amount: number;
	client: string;
	typeId: string;
}

function DepositBody({
	kind,
	onClose,
}: {
	kind: DepositDialogKind;
	onClose: () => void;
}) {
	const session = useSession();
	const userId = session?.id ?? "";
	const users = useUsers();
	const payments = usePayments();
	const clients = useClients();
	const types = usePaymentTypes();
	const accounts = useBankAccounts();
	const bankTypes = useBankTypes();
	const offices = useOffices();
	const reconciled = useBankAccountReconcileds();
	const transfers = useClientTrustTransfers();
	const transferTypes = useClientTrustTransferTypes();
	const entries = useClientTrustTransactions();
	const statuses = useClientTrustTransactionStatuses();
	const [settings] = useProgramSettings();

	const generalType = bankTypes.find((b) => b.SystemCode === "general")?.id;
	const generalAccounts = accounts.filter(
		(a) => a.fkBankTypeID === generalType && !a.ynDeleted && a.ynIsActive,
	);
	const cardKind = kind === "card-debit";
	const defaultAccount = cardKind
		? (generalAccounts.find((a) => a.id === "bka-0002") ?? generalAccounts[0])
		: generalAccounts[0];

	const [accountId, setAccountId] = useState<Key | null>(
		defaultAccount?.id ?? null,
	);
	const [officeId, setOfficeId] = useState<Key | null>(
		users.find((u) => u.id === userId)?.fkOfficeID ?? null,
	);
	const [date, setDate] = useState<DateValue | null>(parseDate(localDate()));
	const [added, setAdded] = useState<string[]>([]);
	const [pick, setPick] = useState<Selection>(new Set());
	const [others, setOthers] = useState<Other[]>([]);
	const [otherDraft, setOtherDraft] = useState({
		description: "",
		amount: Number.NaN,
		client: "",
		typeId: null as Key | null,
	});
	const [otherError, setOtherError] = useState<string | undefined>();
	const [nums, setNums] = useState<number[]>([
		Number.NaN,
		Number.NaN,
		Number.NaN,
		Number.NaN,
		Number.NaN,
	]);
	const [coin, setCoin] = useState<number>(Number.NaN);
	const [errors, setErrors] = useState<FieldErrorRef[]>([]);
	const [fieldText, setFieldText] = useState<Record<string, string>>({});
	const [problem, setProblem] = useState<string | null>(null);
	const problemRef = useRef<HTMLDivElement>(null);
	// A save error sits at the top of the body: bring it into view when the body was scrolled down.
	useEffect(() => {
		if (problem) problemRef.current?.scrollIntoView({ block: "nearest" });
	}, [problem]);
	const [postDated, setPostDated] = useState<Available[] | null>(null);
	const invalid = (field: string) => errors.some((e) => e.field === field);

	// Receipts that can go on this slip (CBR-20): same account and office, kind by payment type.
	const available = useMemo<Available[]>(() => {
		const clientName = (id: string | undefined) => {
			const c = clients.find((x) => x.id === id);
			return c
				? c.FirstName
					? `${c.Lastname}, ${c.FirstName}`
					: c.Lastname
				: "";
		};
		const typeOf = (id: string | undefined) => types.find((t) => t.id === id);
		const out: Available[] = [];
		for (const p of payments) {
			if (
				p.RecordType !== "general-receipt" ||
				p.ynVoid ||
				p.ynNSF ||
				p.fkDepositID ||
				p.fkBankAccountID !== accountId ||
				p.fkOfficeReceivingPaymentID !== officeId
			)
				continue;
			const t = typeOf(p.fkPaymentTypeID);
			const code = t?.SystemCode;
			const isCardType = code === "credit_card" || code === "debit";
			if (cardKind !== isCardType) continue;
			if (code === "e_transfer") continue;
			const bucket: Available["bucket"] =
				code === "cash"
					? "cash"
					: code === "debit"
						? "debit"
						: code === "credit_card"
							? p.CreditCardType === "mc"
								? "mc"
								: p.CreditCardType === "amex"
									? "amex"
									: "visa"
							: "cheque";
			out.push({
				id: p.id,
				source: "payment",
				date: p.Date,
				client: clientName(p.fkClientID),
				typeLabel: t?.Description ?? "",
				chequeDate: p.ChequeDate,
				nameOnCheque: p.NameOnCheque,
				amount: p.Amount,
				bucket,
				paymentTypeId: p.fkPaymentTypeID ?? "",
			});
		}
		return out.sort((a, b) => a.date.localeCompare(b.date));
	}, [payments, accountId, officeId, cardKind, types, clients]);

	// Cheques of trust fee payments waiting for a general deposit (REQ-TRU fee payments by cheque).
	const trustCheques = useMemo(() => {
		const chequeType = transferTypes.find(
			(t) => t.SystemCode === "trust-cheque",
		)?.id;
		return transfers
			.filter(
				(t) =>
					t.Purpose === "trust-fee-payment" &&
					t.fkClientTrustTransferTypeID === chequeType &&
					t.fkGenBankAccountID === accountId &&
					t.fkOfficeID === officeId &&
					!t.fkDepositID &&
					transferState(t, entries, statuses) !== "Undone",
			)
			.sort((a, b) => a.Date.localeCompare(b.Date));
	}, [transfers, transferTypes, accountId, officeId, entries, statuses]);
	const [trustAdded, setTrustAdded] = useState<string[]>([]);
	const [trustPick, setTrustPick] = useState<Selection>(new Set());

	const addedRows = available.filter((a) => added.includes(a.id));
	const waiting = available.filter((a) => !added.includes(a.id));
	const trustWaiting = trustCheques.filter((t) => !trustAdded.includes(t.id));
	const trustOnSlip = trustCheques.filter((t) => trustAdded.includes(t.id));

	const sum = (v: number[]) => roundHalfEven(v.reduce((a, b) => a + b, 0));
	const bucketSum = (b: Available["bucket"]) =>
		sum(addedRows.filter((r) => r.bucket === b).map((r) => r.amount));
	const totals = {
		cash: bucketSum("cash"),
		cheque: roundHalfEven(
			bucketSum("cheque") +
				sum(others.map((o) => o.amount)) +
				sum(trustOnSlip.map((t) => t.TotalAmount)),
		),
		visa: bucketSum("visa"),
		mc: bucketSum("mc"),
		amex: bucketSum("amex"),
		debit: bucketSum("debit"),
	};
	const grand = sum(Object.values(totals));
	const bankFee = roundHalfEven(
		(totals.visa * (settings?.VisaPercent ?? 0) +
			totals.mc * (settings?.MCPercent ?? 0) +
			totals.amex * (settings?.AmexPercent ?? 0)) /
			100,
	);

	const addSelected = () => {
		const ids =
			pick === "all"
				? waiting.map((w) => w.id)
				: [...pick]
						.map(String)
						.filter((id) => waiting.some((w) => w.id === id));
		const trustIds =
			trustPick === "all"
				? trustWaiting.map((t) => t.id)
				: [...trustPick].map(String);
		const rows = waiting.filter((w) => ids.includes(w.id));
		const late = rows.filter((r) => r.chequeDate && r.chequeDate > localDate());
		if (late.length) {
			setPostDated(late);
			return;
		}
		commitAdd(ids, trustIds);
	};
	const commitAdd = (ids: string[], trustIds: string[]) => {
		setAdded((a) => [...a, ...ids]);
		setTrustAdded((a) => [...a, ...trustIds]);
		setPick(new Set());
		setTrustPick(new Set());
		setProblem(null);
	};

	const addOther = () => {
		if (!(otherDraft.amount > 0)) {
			setOtherError(msg("MSG_GLOBAL_E23"));
			return;
		}
		if (otherDraft.description.trim() === "" || otherDraft.typeId === null) {
			setOtherError(parts("MSG_GLOBAL_E13", ["Description, Payment Type"]));
			return;
		}
		setOtherError(undefined);
		setOthers((o) => [
			...o,
			{
				id: `o${o.length + 1}-${otherDraft.description}`,
				description: otherDraft.description.trim(),
				amount: otherDraft.amount,
				client: otherDraft.client.trim(),
				typeId: String(otherDraft.typeId),
			},
		]);
		setOtherDraft({
			description: "",
			amount: Number.NaN,
			client: "",
			typeId: null,
		});
		setProblem(null);
	};

	const changeAccountOrOffice = (set: () => void) => {
		set();
		setAdded([]);
		setTrustAdded([]);
		setPick(new Set());
		setTrustPick(new Set());
	};

	const submit = () => {
		const missing: FieldErrorRef[] = [];
		const text: Record<string, string> = {};
		if (accountId === null)
			missing.push({ field: F.account, label: "Account" });
		if (officeId === null)
			missing.push({ field: F.office, label: "Office Location" });
		const dateText = date?.toString();
		if (!date) missing.push({ field: F.date, label: "Date of Deposit" });
		else if (accountId !== null && dateText) {
			const account = accounts.find((a) => a.id === accountId);
			const last = account
				? lastReconciledDate(account, reconciled)
				: undefined;
			if (last && dateText <= last) {
				missing.push({ field: F.date, label: "Date of Deposit" });
				text[F.date] = parts("MSG_GLOBAL_E27", [last]);
			}
		}
		setFieldText(text);
		setProblem(null);
		if (missing.length) {
			setErrors(missing);
			return;
		}
		setErrors([]);
		if (addedRows.length + others.length + trustOnSlip.length === 0) {
			setProblem(msg("MSG_GLOBAL_E20"));
			return;
		}
		if (!cardKind && totals.cash > 0) {
			const entered = nums.map((n) => (Number.isNaN(n) ? 0 : n));
			const coins = Number.isNaN(coin) ? 0 : coin;
			if (entered.every((n) => n === 0) && coins === 0) {
				setProblem(msg("MSG_PAY_E10"));
				return;
			}
			const counted = roundHalfEven(
				(entered[0] ?? 0) * 5 +
					(entered[1] ?? 0) * 10 +
					(entered[2] ?? 0) * 20 +
					(entered[3] ?? 0) * 50 +
					(entered[4] ?? 0) * 100 +
					coins,
			);
			if (Math.abs(counted - totals.cash) > 0.004) {
				setProblem(msg("MSG_GLOBAL_E19"));
				return;
			}
		}
		// A receipt taken onto another slip meanwhile: re-read before writing (MSG_GLOBAL_E05).
		const stale = addedRows.some((r) => {
			const p = payments.find((x) => x.id === r.id);
			return !p || p.fkDepositID || p.ynVoid || p.ynNSF;
		});
		if (stale) {
			setProblem(msg("MSG_GLOBAL_E05"));
			return;
		}
		const slip = issueNumber("deposit-slip");
		if (slip === undefined) {
			toast.error(msg("MSG_GLOBAL_E15"));
			return;
		}
		const now = new Date();
		const pad = (n: number) => String(n).padStart(2, "0");
		const snap = createSnapShot({
			FileName: slip,
			FileNameFull: `deposit-slip-${slip}.pdf`,
			ReportName: `Deposit Slip ${slip}`,
			ReportCode: "deposit-slip",
			DateCreated: localDate(),
			TimeCreated: `${pad(now.getHours())}:${pad(now.getMinutes())}`,
			ynIsPDF: true,
			ynArchived: false,
			fkUserID: userId,
			ynDeleted: false,
		});
		const entered = nums.map((n) => (Number.isNaN(n) ? 0 : n));
		const deposit = createDeposit({
			DepositNumber: slip,
			DepositKind: kind,
			fkBankAccountID: String(accountId),
			fkOfficeID: String(officeId),
			Date: dateText ?? localDate(),
			CashAmount: totals.cash,
			ChequeAmount: totals.cheque,
			VisaAmount: totals.visa,
			McAmount: totals.mc,
			AmexAmount: totals.amex,
			DebitAmount: totals.debit,
			OtherAmount: 0,
			CoinAmt: cardKind || Number.isNaN(coin) ? 0 : coin,
			Num5: cardKind ? 0 : (entered[0] ?? 0),
			Num10: cardKind ? 0 : (entered[1] ?? 0),
			Num20: cardKind ? 0 : (entered[2] ?? 0),
			Num50: cardKind ? 0 : (entered[3] ?? 0),
			Num100: cardKind ? 0 : (entered[4] ?? 0),
			fkSnapshotID: snap.id,
		});
		for (const r of addedRows) {
			createDepositLine({
				fkDepositID: deposit.id,
				PaymentID: r.id,
				fkPaymentTypeID: r.paymentTypeId,
				Amount: r.amount,
				Client: r.client,
			});
			updatePayment(r.id, { fkDepositID: deposit.id });
		}
		for (const o of others)
			createPaymentCheques({
				fkDepositID: deposit.id,
				Descriptions: o.description,
				Amount: o.amount,
				ClientName: o.client || undefined,
				fkPaymentTypeID: o.typeId,
				ynVoid: false,
			});
		for (const t of trustOnSlip) {
			createPaymentCheques({
				fkDepositID: deposit.id,
				Descriptions: `Voucher ${t.VoucherNumber}`,
				Amount: t.TotalAmount,
				ClientName: t.RecipientName,
				fkPaymentTypeID: types.find((x) => x.SystemCode === "cheque")?.id ?? "",
				fkClientTrustTransferID: t.id,
				ynVoid: false,
			});
			updateClientTrustTransfer(t.id, { fkDepositID: deposit.id });
		}
		logAudit({
			entity: "Deposit",
			recordId: deposit.id,
			action: "Created",
			userId,
		});
		toast.success(`Deposit ${slip} issued`);
		openSnapshot(snap.id);
		onClose();
	};

	const availableColumns: Column<Available>[] = [
		{
			id: "date",
			name: "Date",
			width: 136,
			render: (r) => formatDate(r.date),
		},
		{
			id: "client",
			name: "Client",
			isRowHeader: true,
			render: (r) => r.client,
		},
		{ id: "type", name: "Payment Type", render: (r) => r.typeLabel },
		{
			id: "cheque-date",
			name: "Cheque Date",
			width: 136,
			render: (r) => formatDate(r.chequeDate),
		},
		{
			id: "amount",
			name: "Amount",
			width: 128,
			align: "right",
			render: (r) => <MoneyCell value={r.amount} />,
		},
	];
	const typeOptions = types
		.filter((t) => !t.ynRefund && t.ynIsActive && !t.ynDeleted)
		.map((t) => ({ id: t.id, label: t.Description }));

	return (
		<>
			<FormDialog
				errors={errors}
				isOpen
				onOpenChange={(open) => {
					if (!open) {
						setErrors([]);
						onClose();
					}
				}}
				onSubmit={submit}
				slug={SLUG}
				submitLabel="Process Deposit & Print Report"
				title={cardKind ? "Card/Debit Deposit" : "Deposit Information Form"}
			>
				{problem ? (
					<div className="mb-5" ref={problemRef}>
						<Banner
							data-testid="banner-payments-deposit-problem"
							role="alert"
							tone="danger"
						>
							{problem}
						</Banner>
					</div>
				) : null}
				<FormSection title="Deposit">
					<FieldSpan span={3}>
						<Select
							data-testid={F.account}
							isInvalid={invalid(F.account)}
							isRequired
							label="Account"
							onChange={(k) => changeAccountOrOffice(() => setAccountId(k))}
							options={generalAccounts.map((a) => ({
								id: a.id,
								label: a.AccountName,
							}))}
							value={accountId}
						/>
					</FieldSpan>
					<FieldSpan span={3}>
						<Select
							data-testid={F.office}
							isInvalid={invalid(F.office)}
							isRequired
							label="Office Location"
							onChange={(k) => changeAccountOrOffice(() => setOfficeId(k))}
							options={offices
								.filter((o) => !o.ynDeleted && o.ynIsActive)
								.map((o) => ({ id: o.id, label: o.OfficeName }))}
							value={officeId}
						/>
					</FieldSpan>
					<FieldSpan span={2}>
						<DatePicker
							data-testid={F.date}
							error={fieldText[F.date]}
							isInvalid={invalid(F.date)}
							isRequired
							label="Date of Deposit"
							onChange={setDate}
							value={date}
						/>
					</FieldSpan>
				</FormSection>
				<div
					className="border-line mt-6 flex flex-wrap items-end gap-x-8 gap-y-3 border-t pt-5"
					data-testid="pnl-payments-deposit-totals"
				>
					{(
						[
							["Cash", totals.cash],
							["Cheque", totals.cheque],
							["Visa", totals.visa],
							["M/C", totals.mc],
							["Amex", totals.amex],
							["Debit", totals.debit],
						] as const
					)
						.filter(([, v]) => v > 0)
						.map(([label, v]) => (
							<DataField key={label} label={label}>
								{formatMoney(v)}
							</DataField>
						))}
					<DataField label="Total">{formatMoney(grand)}</DataField>
					{cardKind ? (
						<DataField label="Total Bank Fee (General Account)">
							{formatMoney(bankFee)}
						</DataField>
					) : null}
				</div>
				<FormSection title="Cheques and cash">
					<FieldSpan span={6}>
						<h4 className="text-caption text-fg-2 mb-2 font-medium">
							Available Cheques and Cash from Client Fees
						</h4>
						<div data-required="true">
							<DataTable
								aria-label="Available Cheques and Cash from Client Fees"
								columns={availableColumns}
								data-testid="tbl-payments-deposit-available"
								empty={
									<p
										className="text-body text-fg-muted py-4 text-center"
										data-testid="payments-deposit-available-empty"
									>
										No payments are waiting for this account and office.
									</p>
								}
								getRowId={(r) => r.id}
								onSelectionChange={setPick}
								rowDataAttrs={(r) => ({
									"data-row": "available-payment",
									"data-payment-id": r.id,
								})}
								rows={waiting}
								selectedKeys={pick}
								selectionMode="multiple"
							/>
						</div>
						<div className="mt-3 flex justify-end">
							<Button
								data-testid="payments-deposit-btn-add-selected"
								disabledReason={
									pick === "all" ||
									pick.size > 0 ||
									trustPick === "all" ||
									trustPick.size > 0
										? undefined
										: "Select at least one line first."
								}
								isDisabled={
									!(
										pick === "all" ||
										pick.size > 0 ||
										trustPick === "all" ||
										trustPick.size > 0
									)
								}
								onPress={addSelected}
								variant="secondary"
							>
								Add Selected to this Deposit
							</Button>
						</div>
					</FieldSpan>
					<FieldSpan span={6}>
						<h4 className="text-caption text-fg-2 mb-2 font-medium">
							On this deposit
						</h4>
						<DataTable
							aria-label="On this deposit"
							columns={[...availableColumns]}
							data-testid="tbl-payments-deposit-added"
							empty={
								<p
									className="text-body text-fg-muted py-4 text-center"
									data-testid="payments-deposit-added-empty"
								>
									Nothing added yet.
								</p>
							}
							getRowId={(r) => r.id}
							rowActions={[
								{
									id: "remove",
									label: "Remove",
									"data-testid": "payments-deposit-btn-remove",
									onAction: (r) =>
										setAdded((a) => a.filter((id) => id !== r.id)),
								},
							]}
							rowDataAttrs={(r) => ({
								"data-row": "deposit-payment",
								"data-payment-id": r.id,
							})}
							rows={addedRows}
						/>
					</FieldSpan>
					{!cardKind ? (
						<>
							<FieldSpan span={6}>
								<h4 className="text-caption text-fg-2 mb-2 font-medium">
									Other Cheques & Problem Cheques
								</h4>
								<fieldset
									aria-label="Other Cheques & Problem Cheques"
									className="min-w-0"
									data-testid="pnl-payments-deposit-other"
								>
									<div className="grid grid-cols-6 items-end gap-x-5 gap-y-3">
										<div className="col-span-2">
											<TextField
												data-testid={F.otherDescription}
												label="Description"
												maxLength={50}
												onChange={(v) =>
													setOtherDraft((d) => ({ ...d, description: v }))
												}
												value={otherDraft.description}
											/>
										</div>
										<div className="col-span-2">
											<NumberField
												data-testid={F.otherAmount}
												error={otherError}
												formatOptions={CAD}
												label="Amount"
												onChange={(v) =>
													setOtherDraft((d) => ({ ...d, amount: v }))
												}
												value={otherDraft.amount}
											/>
										</div>
										<div className="col-span-2">
											<TextField
												data-testid="input-payments-deposit-other-client"
												label="Client Name"
												maxLength={50}
												onChange={(v) =>
													setOtherDraft((d) => ({ ...d, client: v }))
												}
												value={otherDraft.client}
											/>
										</div>
										<div className="col-span-3">
											<Select
												data-testid="select-payments-deposit-other-type"
												label="Payment Type"
												onChange={(k) =>
													setOtherDraft((d) => ({ ...d, typeId: k }))
												}
												options={typeOptions}
												value={otherDraft.typeId}
											/>
										</div>
										<div className="col-span-3 pb-0.5">
											<Button
												data-testid="payments-deposit-btn-add-other"
												onPress={addOther}
												variant="secondary"
											>
												<Plus
													aria-hidden="true"
													className="-ml-1 size-4"
													strokeWidth={2}
												/>
												Add Other Payment
											</Button>
										</div>
									</div>
									{others.length > 0 ? (
										<div className="mt-3">
											<DataTable
												aria-label="Other Payments"
												columns={[
													{
														id: "description",
														name: "Description",
														isRowHeader: true,
														render: (o: Other) => o.description,
													},
													{
														id: "client",
														name: "Client",
														render: (o: Other) => o.client,
													},
													{
														id: "amount",
														name: "Amount",
														width: 128,
														align: "right",
														render: (o: Other) => (
															<MoneyCell value={o.amount} />
														),
													},
												]}
												data-testid="tbl-payments-deposit-other"
												getRowId={(o) => o.id}
												rowActions={[
													{
														id: "remove-other",
														label: "Remove",
														"data-testid": "payments-deposit-btn-remove-other",
														onAction: (o) =>
															setOthers((all) =>
																all.filter((x) => x.id !== o.id),
															),
													},
												]}
												rows={others}
											/>
										</div>
									) : null}
								</fieldset>
							</FieldSpan>
							<FieldSpan span={6}>
								<h4 className="text-caption text-fg-2 mb-2 font-medium">
									Available Cheques from Trust Transfers
								</h4>
								<DataTable
									aria-label="Available Cheques from Trust Transfers"
									columns={[
										{
											id: "voucher",
											name: "Voucher #",
											width: 120,
											isRowHeader: true,
											render: (t: (typeof trustCheques)[number]) =>
												String(t.VoucherNumber),
										},
										{
											id: "date",
											name: "Date",
											width: 136,
											render: (t) => formatDate(t.Date),
										},
										{
											id: "recipient",
											name: "Recipient",
											render: (t) => t.RecipientName,
										},
										{
											id: "amount",
											name: "Amount",
											width: 128,
											align: "right",
											render: (t) => <MoneyCell value={t.TotalAmount} />,
										},
									]}
									data-testid="tbl-payments-deposit-trust-cheques"
									empty={
										<p
											className="text-body text-fg-muted py-4 text-center"
											data-testid="payments-deposit-trust-empty"
										>
											No trust cheques are waiting for this account and office.
										</p>
									}
									getRowId={(t) => t.id}
									onSelectionChange={setTrustPick}
									rowDataAttrs={(t) => ({
										"data-row": "trust-cheque",
										"data-voucher": String(t.VoucherNumber),
									})}
									rows={trustWaiting}
									selectedKeys={trustPick}
									selectionMode="multiple"
								/>
							</FieldSpan>
						</>
					) : null}
				</FormSection>
				{!cardKind ? (
					<FormSection title="Cash Breakdown">
						{(["5", "10", "20", "50", "100"] as const).map((v, i) => (
							<FieldSpan key={v} span={2}>
								<NumberField
									data-testid={`input-payments-deposit-num-${v}`}
									label={`$${v}`}
									minValue={0}
									onChange={(n) =>
										setNums((all) => all.map((x, j) => (j === i ? n : x)))
									}
									value={nums[i] ?? Number.NaN}
								/>
							</FieldSpan>
						))}
						<FieldSpan span={2}>
							<NumberField
								data-testid={F.coin}
								formatOptions={CAD}
								label="Coin Amount"
								minValue={0}
								onChange={setCoin}
								value={coin}
							/>
						</FieldSpan>
					</FormSection>
				) : null}
			</FormDialog>
			<ConfirmDialog
				confirmLabel="Add to Deposit"
				data-testid="dlg-payments-deposit-post-dated"
				isOpen={postDated !== null}
				message={
					postDated
						? parts("MSG_GLOBAL_C01", [
								postDated
									.map(
										(r) =>
											`${r.nameOnCheque ?? r.client} ${formatMoney(r.amount)}`,
									)
									.join(", "),
							])
						: ""
				}
				onConfirm={() => {
					const ids = [
						...(pick === "all"
							? waiting.map((w) => w.id)
							: [...pick].map(String)),
					].filter((id) => waiting.some((w) => w.id === id));
					const trustIds =
						trustPick === "all"
							? trustWaiting.map((t) => t.id)
							: [...trustPick].map(String);
					commitAdd(ids, trustIds);
					setPostDated(null);
				}}
				onOpenChange={(open) => !open && setPostDated(null)}
				title="Add post dated cheque?"
			/>
		</>
	);
}
