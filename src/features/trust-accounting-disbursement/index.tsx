"use client";

import { useSearchParams } from "next/navigation";
import { useCallback, useMemo, useState } from "react";
import { logAudit } from "@/entities/audit-entry";
import { useBankAccounts } from "@/entities/bank-account";
import { useBankTypes } from "@/entities/bank-type";
import { useBillableItems } from "@/entities/billable-item";
import { createBillablePaymentEmails } from "@/entities/billable-payment-emails";
import { useCases } from "@/entities/case";
import { useClients } from "@/entities/client";
import {
	createClientTrustTransaction,
	useClientTrustTransactions,
} from "@/entities/client-trust-transaction";
import { useClientTrustTransactionStatuses } from "@/entities/client-trust-transaction-status";
import { createClientTrustTransactionTickets } from "@/entities/client-trust-transaction-tickets";
import { createClientTrustTransfer } from "@/entities/client-trust-transfer";
import { createClientTrustTransferItems } from "@/entities/client-trust-transfer-items";
import { useClientTrustTransferTypes } from "@/entities/client-trust-transfer-type";
import { type Cost, updateCost, useCosts } from "@/entities/cost";
import { createInvoice, useInvoices } from "@/entities/invoice";
import { issueNumber } from "@/entities/number-sequence";
import { useOffices } from "@/entities/office";
import { createPayment } from "@/entities/payment";
import { createPaymentBillable } from "@/entities/payment-billable";
import { createPaymentCost } from "@/entities/payment-cost";
import { allSnapShots, createSnapShot } from "@/entities/snap-shot";
import { useTaxRates } from "@/entities/tax-rate";
import { useTickets } from "@/entities/ticket";
import {
	type TicketBillable,
	updateTicketBillable,
	useTicketBillables,
} from "@/entities/ticket-billable";
import { useUsers } from "@/entities/user";
import { formatMoney, localDate } from "@/shared/lib/format";
import { MESSAGE_PARTS, msg } from "@/shared/lib/messages";
import { useSession } from "@/shared/lib/session";
import {
	capDiscount,
	caseIssuedTotal,
	costOwing,
	feeOwing,
	isBeforeCap,
	planInvoiceIssue,
} from "@/shared/lib/ticket-money";
import type {
	TicketTrust,
	TrustEntry,
	TrustEntryTicket,
} from "@/shared/lib/trust-balance";
import { useDialogParam } from "@/shared/lib/use-dialog-param";
import {
	Banner,
	CAD,
	type Column,
	ComboBox,
	ConfirmDialog,
	DataTable,
	EmptyState,
	type FieldErrorRef,
	FieldSpan,
	FormDialog,
	FormSection,
	type Key,
	MoneyCell,
	Mono,
	NumberField,
	Select,
	type Selection,
	TextField,
	toast,
} from "@/shared/ui";

const SLUG = "trust-accounting-disbursement";
const OFFICE_ACCOUNT: Record<string, string> = {
	"off-0001": "bka-0003",
	"off-0002": "bka-0005",
	"off-0003": "bka-0006",
};
const F = {
	client: "input-trust-accounting-disbursement-client",
	lines: "tbl-trust-accounting-disbursement-lines",
	account: "select-trust-accounting-disbursement-trust-account",
	general: "select-trust-accounting-disbursement-general-account",
	method: "select-trust-accounting-disbursement-method",
	recipient: "input-trust-accounting-disbursement-recipient",
	office: "select-trust-accounting-disbursement-office",
};

export interface DisbursementShortage {
	ticketId: string;
	available: number;
	requested: number;
	short: number;
}

export interface TrustAccountingDisbursementDialogProps {
	/** After Save (`transferId` = the new order, so the page can open "Clients to Notify") or Cancel. */
	onDone: (result: { saved: boolean; transferId?: string }) => void;
	balances: Map<string, TicketTrust>;
	check: (
		add: { entries: TrustEntry[]; lines: TrustEntryTicket[] },
		ticketIds: string[],
	) => DisbursementShortage[];
	formatShortage: (s: DisbursementShortage) => string;
}

interface Line {
	id: string;
	kind: "fee" | "cost";
	ticketId: string;
	pot: string;
	description: string;
	/** Owing now, after the trial CAP discount for an Uninvoiced fee line. */
	owing: number;
	beforeCap: boolean;
	fee?: TicketBillable;
	cost?: Cost;
	/** Default amount to pay: the smaller of the owing and what is left available on the ticket. */
	pay: number;
	/** Available of the ticket before this line. */
	left: number;
}

/** Trust Disbursement (SCR-TRU-02, REQ-TRU-06): pay fees and disbursements of a client's offences from trust.
 *  `?dialog=trust-accounting-disbursement&ticket=<id>` (ROLE-ADMIN). */
export function TrustAccountingDisbursementDialog(
	props: TrustAccountingDisbursementDialogProps,
) {
	const dialog = useDialogParam(SLUG, { clear: ["ticket", "returnTo"] });
	const role = useSession()?.role;
	if (!dialog.isOpen || role !== "ROLE-ADMIN") return null;
	return <DisbursementForm {...props} />;
}

function DisbursementForm({
	onDone,
	balances,
	check,
	formatShortage,
}: TrustAccountingDisbursementDialogProps) {
	const params = useSearchParams();
	const session = useSession();
	const users = useUsers();
	const tickets = useTickets();
	const cases = useCases();
	const clients = useClients();
	const offices = useOffices();
	const fees = useTicketBillables();
	const costs = useCosts();
	const items = useBillableItems();
	const invoices = useInvoices();
	const taxRates = useTaxRates();
	const entries = useClientTrustTransactions();
	const statuses = useClientTrustTransactionStatuses();
	const types = useClientTrustTransferTypes();
	const bankAccounts = useBankAccounts();
	const bankTypes = useBankTypes();

	const ticketParam = params?.get("ticket") ?? undefined;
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
	const fixedClient = tickets.find((t) => t.id === ticketParam)?.fkClientID;
	const [pickedClient, setPickedClient] = useState<Key | null>(null);
	const clientId = fixedClient ?? (pickedClient ? String(pickedClient) : "");

	const [office, setOffice] = useState<Key | null>(userOffice ?? null);
	const [account, setAccount] = useState<Key | null>(null);
	const [general, setGeneral] = useState<Key | null>("bka-0001");
	const [method, setMethod] = useState<Key | null>(null);
	const [chequeNumber, setChequeNumber] = useState("");
	const [recipientEdit, setRecipientEdit] = useState<string | null>(null);
	const [deselected, setDeselected] = useState<Set<string>>(new Set());
	const [amounts, setAmounts] = useState<Record<string, number>>({});
	const [errors, setErrors] = useState<FieldErrorRef[]>([]);
	const [errorText, setErrorText] = useState<Record<string, string>>({});
	const [confirm, setConfirm] = useState(false);

	const officeName = offices.find(
		(o) => o.id === String(office ?? ""),
	)?.OfficeName;
	const recipient = recipientEdit ?? officeName ?? "";
	const accountId = account
		? String(account)
		: (OFFICE_ACCOUNT[String(office ?? "")] ?? "");

	// ── Owing lines, in payment order, with the default amount to pay ───────────────────────────
	const plan = useMemo(() => {
		const today = localDate();
		const mine = tickets.filter(
			(t) => t.fkClientID === clientId && !t.ynDeleted,
		);
		const ordered = [...mine].sort(
			(a, b) =>
				Number(b.id === ticketParam) - Number(a.id === ticketParam) ||
				a.POT.localeCompare(b.POT),
		);
		const allLines: Omit<Line, "pay" | "left">[] = [];
		for (const t of ordered) {
			const kase = cases.find((c) => c.id === t.fkTicketFileNumberID);
			const caseTicketIds = tickets
				.filter((x) => x.fkTicketFileNumberID === t.fkTicketFileNumberID)
				.map((x) => x.id);
			const caseFees = fees.filter(
				(f) => caseTicketIds.includes(f.fkTicketID) && !f.ynDeleted,
			);
			const trial = new Map<string, number>();
			if (kase) {
				const uninvoiced = caseFees.filter((f) => !f.fkInvoiceID);
				for (const r of capDiscount(
					uninvoiced,
					kase,
					caseIssuedTotal(caseTicketIds, fees, invoices),
					taxRates,
				))
					trial.set(r.id, r.Total);
			}
			for (const f of fees.filter(
				(x) =>
					x.fkTicketID === t.id && !x.ynDeleted && x.DateCompleted <= today,
			)) {
				const total = trial.get(f.id);
				const owing = f.fkInvoiceID
					? feeOwing(f)
					: Math.round(
							((total ?? f.SubTotal) - f.TotalPaid - f.WriteOffAmount) * 100,
						) / 100;
				if (owing > 0)
					allLines.push({
						id: f.id,
						kind: "fee",
						ticketId: t.id,
						pot: t.POT,
						description:
							items.find((i) => i.id === f.fkBillableItemID)?.Description ?? "",
						owing,
						beforeCap: isBeforeCap(f),
						fee: f,
					});
			}
			for (const c of costs.filter(
				(x) =>
					x.fkTicketID === t.id && !x.ynDeleted && x.DateCostIncurred <= today,
			))
				if (costOwing(c) > 0)
					allLines.push({
						id: c.id,
						kind: "cost",
						ticketId: t.id,
						pot: t.POT,
						description: c.Description,
						owing: costOwing(c),
						beforeCap: false,
						cost: c,
					});
		}
		const left = new Map<string, number>();
		const cappedFirst = new Map<string, string>();
		const included: Line[] = [];
		const lacking: { line: Omit<Line, "pay" | "left">; available: number }[] =
			[];
		const shortfall = new Set<string>();
		const capNote = new Set<string>();
		for (const l of allLines) {
			const t = tickets.find((x) => x.id === l.ticketId);
			const kase = cases.find((c) => c.id === t?.fkTicketFileNumberID);
			const capped =
				kase && kase.FeeTotal !== undefined && !kase.ynDisableCappedBilling;
			if (capped && kase) {
				const first = cappedFirst.get(kase.id);
				if (first && first !== l.ticketId) {
					capNote.add(l.pot);
					continue;
				}
				cappedFirst.set(kase.id, l.ticketId);
			}
			const b = balances.get(l.ticketId);
			if ((b?.book ?? 0) < 0) {
				shortfall.add(l.pot);
				continue;
			}
			const available = left.get(l.ticketId) ?? b?.available ?? 0;
			const pay = Math.round(Math.min(l.owing, available) * 100) / 100;
			if (pay <= 0) {
				lacking.push({ line: l, available });
				continue;
			}
			left.set(l.ticketId, Math.round((available - pay) * 100) / 100);
			included.push({ ...l, pay, left: available });
		}
		return {
			included,
			lacking,
			shortfall: [...shortfall],
			capNote: [...capNote],
		};
	}, [
		clientId,
		ticketParam,
		tickets,
		cases,
		fees,
		costs,
		items,
		invoices,
		taxRates,
		balances,
	]);

	const selectedIds = new Set(
		plan.included.filter((l) => !deselected.has(l.id)).map((l) => l.id),
	);
	const amountOf = (l: Line) => Math.min(amounts[l.id] ?? l.pay, l.pay);
	const total =
		Math.round(
			plan.included
				.filter((l) => selectedIds.has(l.id))
				.reduce((s, l) => s + Math.max(amountOf(l), 0), 0) * 100,
		) / 100;

	const trustTypeIds = new Set(
		bankTypes.filter((b) => b.SystemCode === "trust").map((b) => b.id),
	);
	const genTypeIds = new Set(
		bankTypes.filter((b) => b.SystemCode === "general").map((b) => b.id),
	);
	const trustOptions = bankAccounts
		.filter(
			(a) => trustTypeIds.has(a.fkBankTypeID) && a.ynIsActive && !a.ynDeleted,
		)
		.map((a) => ({ id: a.id, label: a.AccountName }));
	const generalOptions = bankAccounts
		.filter(
			(a) => genTypeIds.has(a.fkBankTypeID) && a.ynIsActive && !a.ynDeleted,
		)
		.map((a) => ({ id: a.id, label: a.AccountName }));
	const methodOptions = types
		.filter((t) => t.SystemCode !== "trust-internal")
		.map((t) => ({ id: t.id, label: t.Description }));
	const officeOptions = offices
		.filter((o) => o.ynIsActive && !o.ynDeleted)
		.map((o) => ({ id: o.id, label: o.OfficeName }));
	const clientOptions = useMemo(
		() =>
			clients
				.filter((c) => !c.ynDeleted)
				.map((c) => ({ id: c.id, label: clientName(c.id) }))
				.sort((a, b) => a.label.localeCompare(b.label)),
		[clients, clientName],
	);
	const book = entries
		.filter((e) => e.fkBankAccountID === accountId)
		.reduce((s, e) => s + e.Credit - e.Debit, 0);
	const invalid = (field: string) => errors.some((e) => e.field === field);

	// ── Save ────────────────────────────────────────────────────────────────────────────────────
	const validate = (): boolean => {
		const refs: FieldErrorRef[] = [];
		const text: Record<string, string> = {};
		const add = (field: string, label: string, message?: string) => {
			refs.push({ field, label });
			if (message) text[field] = message;
		};
		if (!clientId) add(F.client, "Client");
		const chosen = plan.included.filter(
			(l) => selectedIds.has(l.id) && amountOf(l) > 0,
		);
		if (chosen.length === 0)
			add(F.lines, "Billables and Disbursements Owing", msg("MSG_TRU_E21"));
		if (!accountId) add(F.account, "Trust Account");
		if (!general) add(F.general, "General Account");
		if (!method) add(F.method, "Payment Method");
		if (!recipient.trim()) add(F.recipient, "Recipient");
		if (!office) add(F.office, "Office");
		if (refs.length === 0) {
			const perTicket = new Map<string, number>();
			for (const l of chosen)
				perTicket.set(
					l.ticketId,
					(perTicket.get(l.ticketId) ?? 0) + amountOf(l),
				);
			const today = localDate();
			const payout =
				statuses.find((s) => s.SystemCode === "trust-payout")?.id ?? "cts-0002";
			const short = check(
				{
					entries: [...perTicket.entries()].map(([id, a]) => ({
						id: `tmp-${id}`,
						fkClientID: clientId,
						fkClientTrustTransactionStatusID: payout,
						fkBankAccountID: accountId,
						TimeStamp: today,
						Credit: 0,
						Debit: a,
						ynCleared: false,
					})),
					lines: [...perTicket.entries()].map(([id, a]) => ({
						fkClientTrustTransactionID: `tmp-${id}`,
						fkTicketID: id,
						Amount: a,
					})),
				},
				[...perTicket.keys()],
			)[0];
			if (short)
				add(
					F.lines,
					"Billables and Disbursements Owing",
					formatShortage(short),
				);
		}
		setErrors(refs);
		setErrorText(text);
		return refs.length === 0;
	};

	const submit = () => {
		if (!validate()) return;
		if (book - total < 0) setConfirm(true);
		else save();
	};

	const save = () => {
		const userId = session?.id ?? "";
		const now = new Date();
		const today = localDate(now);
		const hhmm = `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
		const chosen = plan.included.filter(
			(l) => selectedIds.has(l.id) && amountOf(l) > 0,
		);
		const ticketIds = [...new Set(chosen.map((l) => l.ticketId))];

		// 1. invoices for the Uninvoiced lines (plan/_shared.md §1); nothing is written if one of them fails
		const plans = [];
		for (const id of ticketIds) {
			const t = tickets.find((x) => x.id === id);
			if (!t) continue;
			const kase = cases.find((c) => c.id === t.fkTicketFileNumberID);
			const lines = chosen.filter((l) => l.ticketId === id);
			const feeLines = lines.flatMap((l) =>
				l.fee && !l.fee.fkInvoiceID ? [l.fee] : [],
			);
			const costLines = lines.flatMap((l) =>
				l.cost && !l.cost.fkInvoiceID ? [l.cost] : [],
			);
			if (feeLines.length + costLines.length === 0) continue;
			const p = planInvoiceIssue({
				ticket: t,
				fees: feeLines,
				costs: costLines,
				capCase: kase ?? { ynDisableCappedBilling: true },
				issuedTotal: caseIssuedTotal(
					tickets
						.filter((x) => x.fkTicketFileNumberID === t.fkTicketFileNumberID)
						.map((x) => x.id),
					fees,
					invoices,
				),
				taxRates,
				nextInvoiceNumber: () => issueNumber("invoice"),
				userId,
				now,
			});
			if (p.error) {
				toast.error(msg(p.error));
				return;
			}
			plans.push(p);
		}
		const voucher = issueNumber("trust-disbursement");
		if (voucher === undefined) {
			toast.error(msg("MSG_GLOBAL_E15"));
			return;
		}
		for (const p of plans) {
			const snap = createSnapShot(p.snapshot);
			const inv = createInvoice({ ...p.invoice, fkSnapshotID: snap.id });
			for (const { id, ...cap } of p.feeUpdates)
				updateTicketBillable(id, { ...cap, fkInvoiceID: inv.id });
			for (const id of p.costIds) updateCost(id, { fkInvoiceID: inv.id });
		}

		// 2. vouchers
		const nextFile = Math.max(0, ...allSnapShots().map((s) => s.FileName)) + 1;
		const snapBase = {
			DateCreated: today,
			TimeCreated: hhmm,
			ynIsPDF: true as const,
			ynArchived: false,
			fkUserID: userId,
			ynDeleted: false,
		};
		const voucherSnap = createSnapShot({
			...snapBase,
			FileName: nextFile,
			FileNameFull: `trust-disbursement-${voucher}.pdf`,
			ReportName: `Trust Disbursement ${voucher}`,
			ReportCode: "trust-disbursement",
		});
		const feeSnap = createSnapShot({
			...snapBase,
			FileName: nextFile + 1,
			FileNameFull: `trust-fee-receipt-${voucher}.pdf`,
			ReportName: `Trust Fee Receipt ${voucher}`,
			ReportCode: "trust-fee-receipt",
		});
		const transfer = createClientTrustTransfer({
			Purpose: "trust-fee-payment",
			VoucherNumber: voucher,
			Date: today,
			fkOfficeID: String(office),
			fkTrustBankAccountID: accountId,
			fkGenBankAccountID: String(general),
			TotalAmount: total,
			RecipientName: recipient.trim(),
			...(chequeNumber.trim() ? { ChequeNumber: chequeNumber.trim() } : {}),
			fkClientTrustTransferTypeID: String(method),
			fkUserID: userId,
			fkSnapshotID: voucherSnap.id,
			fkReceiptSnapshotID: feeSnap.id,
		});

		// 3. per ticket: payout entry, transfer items, trust-fee payment with its lines, notice row
		const stamp = `${today}T${hhmm}:00`;
		for (const id of ticketIds) {
			const lines = chosen.filter((l) => l.ticketId === id);
			const sum =
				Math.round(lines.reduce((s, l) => s + amountOf(l), 0) * 100) / 100;
			const before =
				Math.round(lines.reduce((s, l) => s + l.owing, 0) * 100) / 100;
			const entry = createClientTrustTransaction({
				fkClientID: clientId,
				fkClientTrustTransactionStatusID:
					statuses.find((s) => s.SystemCode === "trust-payout")?.id ??
					"cts-0002",
				fkBankAccountID: accountId,
				fkOfficeReceivingPaymentID: String(office),
				DateTimeStamp: stamp,
				TimeStamp: today,
				Credit: 0,
				Debit: sum,
				fkClientTrustTransferID: transfer.id,
				ynCleared: false,
				ynClearedByDeposit: false,
				fkUserID: userId,
			});
			createClientTrustTransactionTickets({
				fkClientTrustTransactionID: entry.id,
				fkTicketID: id,
				Amount: sum,
			});
			const payment = createPayment({
				RecordType: "trust-fee",
				fkTicketID: id,
				fkClientID: clientId,
				Date: today,
				DateTimeStamp: stamp,
				Amount: sum,
				Balance: Math.round((before - sum) * 100) / 100,
				OldBalance: before,
				TNR: before,
				TNS: Math.round((before - sum) * 100) / 100,
				fkOfficeReceivingPaymentID: String(office),
				fkBankAccountID: String(general),
				fkTransferID: transfer.id,
				ynVoid: false,
				ynNSF: false,
				fkUserID: userId,
			});
			lines.forEach((l, i) => {
				const paid = amountOf(l);
				const after = Math.round((l.owing - paid) * 100) / 100;
				createClientTrustTransferItems({
					fkClientTrustTransferID: transfer.id,
					fkClientTrustTransactionID: entry.id,
					...(l.kind === "fee" ? { fkBillableID: l.id } : { fkCostID: l.id }),
					Amount: paid,
					PaymentOrder: i + 1,
				});
				if (l.fee) {
					updateTicketBillable(l.id, { TotalPaid: l.fee.TotalPaid + paid });
					createPaymentBillable({
						fkPaymentID: payment.id,
						fkBillableID: l.id,
						PreviousBalance: l.owing,
						PaymentOrder: i + 1,
						AmountPaid: paid,
						NewBalance: after,
					});
				} else if (l.cost) {
					updateCost(l.id, {
						Balance: Math.round((l.cost.Balance - paid) * 100) / 100,
					});
					createPaymentCost({
						fkPaymentID: payment.id,
						fkCostID: l.id,
						PreviousBalance: l.owing,
						PaymentOrder: i + 1,
						AmountPaid: paid,
						NewBalance: after,
					});
				}
			});
			createBillablePaymentEmails({
				fkClientTrustTransferID: transfer.id,
				fkClientID: clientId,
				fkTicketID: id,
				ynEmailSent: false,
			});
		}
		logAudit({
			entity: "ClientTrustTransfer",
			recordId: transfer.id,
			action: "Created",
			userId,
		});
		toast.success(`Voucher ${voucher} issued`);
		onDone({ saved: true, transferId: transfer.id });
	};

	// ── Table ───────────────────────────────────────────────────────────────────────────────────
	const columns: Column<Line>[] = [
		{
			id: "offence",
			name: "Offence #",
			width: 136,
			render: (l) => <Mono>{l.pot}</Mono>,
		},
		{
			id: "description",
			name: "Description",
			isRowHeader: true,
			wrap: true,
			render: (l) => l.description,
		},
		{
			id: "owing",
			name: "Balance Owing",
			width: 176,
			align: "right",
			render: (l) => (
				<span className="inline-flex items-baseline justify-end gap-2">
					{l.beforeCap ? (
						<span className="text-caption text-fg-muted">before CAP</span>
					) : null}
					<MoneyCell owing value={l.owing} />
				</span>
			),
		},
		{
			id: "available",
			name: "Available",
			width: 120,
			align: "right",
			render: (l) => <MoneyCell value={l.left} />,
		},
		{
			id: "amount",
			name: "Amount to Pay",
			width: 160,
			align: "right",
			render: (l) => (
				<NumberField
					className="[&>div:first-child]:sr-only"
					data-testid={`input-trust-accounting-disbursement-amount-${l.id}`}
					formatOptions={CAD}
					isDisabled={!selectedIds.has(l.id)}
					label={`Amount to pay for ${l.pot}`}
					maxValue={l.pay}
					minValue={0}
					onChange={(v) =>
						setAmounts((a) => ({ ...a, [l.id]: Number.isNaN(v) ? 0 : v }))
					}
					value={amountOf(l)}
				/>
			),
		},
	];
	const [w02Head = "", , w02Tail = ""] = MESSAGE_PARTS.MSG_TRU_W02 ?? [];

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
				submitLabel="Save"
				title={
					clientId
						? `Trust Disbursement: ${clientName(clientId)}`
						: "Trust Disbursement"
				}
			>
				<FormSection title="Billables and Disbursements Owing">
					{!fixedClient ? (
						<FieldSpan span={6}>
							<ComboBox
								data-testid={F.client}
								error={errorText[F.client]}
								isInvalid={invalid(F.client)}
								isRequired
								label="Client"
								onSelectionChange={(k) => {
									setPickedClient(k);
									setDeselected(new Set());
									setAmounts({});
								}}
								options={clientOptions}
								selectedKey={pickedClient}
							/>
						</FieldSpan>
					) : null}
					{plan.lacking.length > 0 ? (
						<FieldSpan span={6}>
							<Banner
								data-testid="banner-trust-accounting-disbursement-lacking"
								tone="warning"
							>
								{w02Head}
								<ul className="mt-1 list-disc pl-5">
									{plan.lacking.map(({ line, available }) => (
										<li key={line.id}>
											{line.pot}, {line.description}: available{" "}
											{formatMoney(available)}, requested{" "}
											{formatMoney(line.owing)}, short{" "}
											{formatMoney(Math.max(line.owing - available, 0))}
										</li>
									))}
								</ul>
								{w02Tail}
							</Banner>
						</FieldSpan>
					) : null}
					{plan.shortfall.length > 0 ? (
						<FieldSpan span={6}>
							<Banner
								data-testid="banner-trust-accounting-disbursement-shortfall"
								tone="danger"
							>
								{msg("MSG_GLOBAL_W01")} Offence # {plan.shortfall.join(", ")}.
							</Banner>
						</FieldSpan>
					) : null}
					<FieldSpan span={6}>
						<p
							className="text-body text-fg mb-2 text-right tabular-nums"
							data-testid="trust-accounting-disbursement-total"
						>
							<span className="text-fg-muted">Total to pay: </span>
							<span className="font-semibold">{formatMoney(total)}</span>
						</p>
						<DataTable
							aria-label="Billables and Disbursements Owing"
							columns={columns}
							data-testid={F.lines}
							dependencies={[amounts, deselected, errors]}
							empty={
								<EmptyState
									className="py-8"
									data-testid="trust-accounting-disbursement-lines-empty"
									title={
										clientId
											? "Nothing is owing on this client's offences."
											: "Choose a client to see what is owing."
									}
								/>
							}
							getRowId={(l) => l.id}
							onSelectionChange={(keys: Selection) => {
								const on =
									keys === "all"
										? new Set(plan.included.map((l) => l.id))
										: new Set([...keys].map(String));
								setDeselected(
									new Set(
										plan.included.filter((l) => !on.has(l.id)).map((l) => l.id),
									),
								);
							}}
							rowDataAttrs={(l) => ({
								"data-row": "owing-line",
								"data-line-id": l.id,
							})}
							rows={plan.included}
							selectedKeys={selectedIds}
							selectionMode="multiple"
						/>
						{plan.capNote.length > 0 ? (
							<p className="text-caption text-fg-muted mt-2">
								Only one offence of a capped case per disbursement (not added:{" "}
								{plan.capNote.join(", ")}).
							</p>
						) : null}
						{errorText[F.lines] ? (
							<p className="text-caption text-danger mt-2 font-medium">
								{errorText[F.lines]}
							</p>
						) : null}
					</FieldSpan>
				</FormSection>
				<FormSection title="Disbursement">
					<FieldSpan span={3}>
						<Select
							data-testid={F.account}
							description={`Book balance: ${formatMoney(book)}`}
							error={errorText[F.account]}
							isInvalid={invalid(F.account)}
							isRequired
							label="Trust Account"
							onChange={setAccount}
							options={trustOptions}
							value={accountId || null}
						/>
					</FieldSpan>
					<FieldSpan span={3}>
						<Select
							data-testid={F.general}
							error={errorText[F.general]}
							isInvalid={invalid(F.general)}
							isRequired
							label="General Account"
							onChange={setGeneral}
							options={generalOptions}
							value={general}
						/>
					</FieldSpan>
					<FieldSpan span={2}>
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
					<FieldSpan span={2}>
						<TextField
							data-testid="input-trust-accounting-disbursement-cheque-number"
							label="Cheque #"
							maxLength={50}
							onChange={setChequeNumber}
							value={chequeNumber}
						/>
					</FieldSpan>
					<FieldSpan span={2}>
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
				</FormSection>
			</FormDialog>
			<ConfirmDialog
				confirmLabel="Continue"
				data-testid="dlg-trust-accounting-disbursement-negative"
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
