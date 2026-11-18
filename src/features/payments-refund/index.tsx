"use client";

import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { logAudit } from "@/entities/audit-entry";
import { useBankAccounts } from "@/entities/bank-account";
import { useBankTypes } from "@/entities/bank-type";
import { useBillableItems } from "@/entities/billable-item";
import { useCases } from "@/entities/case";
import { useClients } from "@/entities/client";
import { useClientTrustTransfers } from "@/entities/client-trust-transfer";
import { updateCost, useCosts } from "@/entities/cost";
import { useInvoices } from "@/entities/invoice";
import { useOffices } from "@/entities/office";
import {
	createPayment,
	PaymentBalanceModeLabels,
	type PaymentRefundReason,
	PaymentRefundReasonValues,
	usePayments,
} from "@/entities/payment";
import {
	createPaymentBillable,
	usePaymentBillables,
} from "@/entities/payment-billable";
import { createPaymentCost, usePaymentCosts } from "@/entities/payment-cost";
import { createPaymentTickets } from "@/entities/payment-tickets";
import { usePaymentTypes } from "@/entities/payment-type";
import { createSnapShot } from "@/entities/snap-shot";
import { useTickets } from "@/entities/ticket";
import {
	updateTicketBillable,
	useTicketBillables,
} from "@/entities/ticket-billable";
import { useUsers } from "@/entities/user";
import { formatMoney, localDate } from "@/shared/lib/format";
import { MESSAGE_PARTS, type MessageCode, msg } from "@/shared/lib/messages";
import { useSession } from "@/shared/lib/session";
import {
	costOwing,
	costPaid,
	feeOwing,
	roundHalfEven,
} from "@/shared/lib/ticket-money";
import { useDialogParam } from "@/shared/lib/use-dialog-param";
import {
	Banner,
	CAD,
	type Column,
	ComboBox,
	DataTable,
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

const SLUG = "payments-refund";

const F = {
	ticket: "input-payments-refund-ticket",
	type: "select-payments-refund-type",
	lines: "tbl-payments-refund-lines",
	options: "select-payments-refund-options",
	reason: "select-payments-refund-reason",
	payType: "select-payments-refund-payment-type",
	cheque: "input-payments-refund-cheque-number",
	office: "select-payments-refund-office",
	account: "select-payments-refund-account",
} as const;

export interface PaymentsRefundDialogProps {
	/** `&ticket=<id>`: the offence is known, the dialog has no "Offence #" field. */
	ticketId?: string;
	/** `&returnTo=<path>`: where Save and Cancel go back to. */
	returnTo?: string;
}

function parts(code: MessageCode, values: string[]): string {
	let k = 0;
	return (MESSAGE_PARTS[code] ?? [])
		.map((p) => (p === null ? (values[k++] ?? "") : p))
		.join(" ")
		.replace(/\s+([.,)])/g, "$1")
		.replace(/\(\s+/g, "(");
}

interface RefundLine {
	id: string;
	kind: "fee" | "cost";
	description: string;
	invoiceNumber: number | undefined;
	/** Refund: amount paid on the line. Bad Debt: amount owing. */
	paid: number;
	/** Refund: ceiling of the line (BR-PAY-08, BR-PAY-09). Bad Debt: the amount owing. */
	max: number;
}

/** Refund part or all of what was paid, or write the rest off as Bad Debt (SCR-PAY-02, REQ-PAY-05, REQ-PAY-12).
 *  ROLE-ADMIN only. Opens with `?dialog=payments-refund[&ticket=<id>][&returnTo=<path>]`. */
export function PaymentsRefundDialog(props: PaymentsRefundDialogProps) {
	const dialog = useDialogParam(SLUG, { clear: ["ticket", "returnTo"] });
	const router = useRouter();
	if (!dialog.isOpen) return null;
	const returnTo =
		props.returnTo?.startsWith("/") && !props.returnTo.startsWith("//")
			? props.returnTo
			: undefined;
	const finish = () => {
		if (returnTo) router.push(returnTo);
		else dialog.close();
	};
	return (
		<RefundBody
			key={props.ticketId ?? "new"}
			onFinish={finish}
			ticketId={props.ticketId}
		/>
	);
}

function RefundBody({
	ticketId: ticketParam,
	onFinish,
}: {
	ticketId?: string;
	onFinish: () => void;
}) {
	const session = useSession();
	const userId = session?.id ?? "";
	const isAdmin = session?.role === "ROLE-ADMIN";
	const users = useUsers();
	const tickets = useTickets();
	const clients = useClients();
	const cases = useCases();
	const allFees = useTicketBillables();
	const allCosts = useCosts();
	const items = useBillableItems();
	const payments = usePayments();
	const pBillables = usePaymentBillables();
	const pCosts = usePaymentCosts();
	const transfers = useClientTrustTransfers();
	const types = usePaymentTypes();
	const accounts = useBankAccounts();
	const generalType = useBankTypes().find(
		(b) => b.SystemCode === "general",
	)?.id;
	const invoices = useInvoices();
	const offices = useOffices();

	const closing = useRef(false);
	useEffect(() => {
		if (!isAdmin && !closing.current) {
			closing.current = true;
			onFinish();
		}
	}, [isAdmin, onFinish]);

	const [ticketId, setTicketId] = useState<Key | null>(ticketParam ?? null);
	const [refundType, setRefundType] = useState<Key>("Refund");
	const [order, setOrder] = useState<string[]>([]);
	const [amounts, setAmounts] = useState<Record<string, number>>({});
	const [mode, setMode] = useState<Key | null>(null);
	const [reason, setReason] = useState<Key | null>(null);
	const [typeId, setTypeId] = useState<Key | null>(null);
	const [cheque, setCheque] = useState("");
	const generalAccounts = accounts.filter(
		(a) => a.fkBankTypeID === generalType && !a.ynDeleted && a.ynIsActive,
	);
	const [officeId, setOfficeId] = useState<Key | null>(
		users.find((u) => u.id === userId)?.fkOfficeID ?? null,
	);
	const [accountId, setAccountId] = useState<Key | null>(
		generalAccounts.find((a) => a.id === "bka-0001")?.id ??
			generalAccounts[0]?.id ??
			null,
	);
	const [errors, setErrors] = useState<FieldErrorRef[]>([]);
	const clearError = (field: string) =>
		setErrors((e) =>
			e.some((x) => x.field === field) ? e.filter((x) => x.field !== field) : e,
		);
	const [fieldText, setFieldText] = useState<Record<string, string>>({});
	const [lineError, setLineError] = useState<string | null>(null);
	const invalid = (field: string) => errors.some((e) => e.field === field);

	const ticket = tickets.find((t) => t.id === ticketId);
	const client = ticket
		? clients.find((c) => c.id === ticket.fkClientID)
		: undefined;
	const kase = ticket
		? cases.find((c) => c.id === ticket.fkTicketFileNumberID)
		: undefined;
	const isBadDebt = refundType === "Bad Debt";
	const typeCode = types.find((t) => t.id === typeId)?.SystemCode;
	const isChequeRefund = typeCode === "refund_cheque";

	const ticketOptions = useMemo(
		() =>
			tickets
				.filter((t) => {
					const c = clients.find((x) => x.id === t.fkClientID);
					return !t.ynDeleted && c && !c.ynDeleted;
				})
				.map((t) => {
					const c = clients.find((x) => x.id === t.fkClientID);
					return {
						id: t.id,
						label: `${t.POT} · ${c?.FirstName ? `${c.Lastname}, ${c.FirstName}` : c?.Lastname}`,
					};
				}),
		[tickets, clients],
	);

	const fees = useMemo(
		() =>
			ticket
				? allFees.filter((f) => f.fkTicketID === ticket.id && !f.ynDeleted)
				: [],
		[allFees, ticket],
	);
	const costs = useMemo(
		() =>
			ticket
				? allCosts.filter((c) => c.fkTicketID === ticket.id && !c.ynDeleted)
				: [],
		[allCosts, ticket],
	);

	// What the general account holds on each line (BR-PAY-08, BR-PAY-09): receipts, refunds and NSF reversals that are
	// not void, plus trust fee payments whose cheque cleared or went on a general deposit.
	const held = useMemo(() => {
		const transferById = new Map(transfers.map((t) => [t.id, t]));
		const counts = new Set(
			payments
				.filter((p) => {
					if (p.ynVoid) return false;
					if (p.RecordType === "trust-fee") {
						const t = p.fkTransferID
							? transferById.get(p.fkTransferID)
							: undefined;
						return Boolean(t?.DateCleared || t?.fkDepositID || p.fkDepositID);
					}
					return (
						p.RecordType === "general-receipt" ||
						p.RecordType === "refund" ||
						p.RecordType === "nsf-reversal"
					);
				})
				.map((p) => p.id),
		);
		const m = new Map<string, number>();
		const add = (line: string, pay: string, v: number) => {
			if (counts.has(pay)) m.set(line, (m.get(line) ?? 0) + v);
		};
		for (const r of pBillables)
			add(r.fkBillableID, r.fkPaymentID, r.AmountPaid);
		for (const r of pCosts) add(r.fkCostID, r.fkPaymentID, r.AmountPaid);
		return m;
	}, [payments, pBillables, pCosts, transfers]);

	const lines = useMemo<RefundLine[]>(() => {
		const itemName = (id: string) =>
			items.find((i) => i.id === id)?.Description ?? "Billable";
		const feeLines = fees.map<RefundLine | null>((f) => {
			const paid = f.TotalPaid;
			const owing = feeOwing(f);
			if (isBadDebt) {
				if (!f.fkInvoiceID || owing <= 0.004) return null;
				return {
					id: f.id,
					kind: "fee",
					description: itemName(f.fkBillableItemID),
					invoiceNumber: undefined,
					paid: owing,
					max: owing,
				};
			}
			if (paid <= 0.004) return null;
			return {
				id: f.id,
				kind: "fee",
				description: itemName(f.fkBillableItemID),
				invoiceNumber: undefined,
				paid,
				max: roundHalfEven(Math.max(0, Math.min(paid, held.get(f.id) ?? 0))),
			};
		});
		const costLines = costs.map<RefundLine | null>((c) => {
			const paid = costPaid(c);
			const owing = costOwing(c);
			if (isBadDebt) {
				if (!c.fkInvoiceID || owing <= 0.004) return null;
				return {
					id: c.id,
					kind: "cost",
					description: c.Description,
					invoiceNumber: undefined,
					paid: owing,
					max: owing,
				};
			}
			if (paid <= 0.004) return null;
			return {
				id: c.id,
				kind: "cost",
				description: c.Description,
				invoiceNumber: undefined,
				paid,
				max: roundHalfEven(Math.max(0, Math.min(paid, held.get(c.id) ?? 0))),
			};
		});
		return [...feeLines, ...costLines].filter(
			(l): l is RefundLine => l !== null,
		);
	}, [fees, costs, items, held, isBadDebt]);
	const lineById = new Map(lines.map((l) => [l.id, l] as const));
	const chosenIds = order.filter((id) => lineById.has(id));
	const selected = new Set(chosenIds);
	const amountOf = (id: string) => {
		const l = lineById.get(id);
		if (!l) return 0;
		return isBadDebt ? l.max : (amounts[id] ?? l.max);
	};

	const chooseTicket = (k: Key | null) => {
		setTicketId(k);
		setOrder([]);
		setAmounts({});
		setLineError(null);
	};
	const chooseType = (k: Key | null) => {
		setRefundType(k ?? "Refund");
		setOrder([]);
		setAmounts({});
		setLineError(null);
		if (k === "Bad Debt") setMode("RemoveBalance");
		else setMode(null);
	};
	const changeSelection = (keys: Selection) => {
		clearError(F.lines);
		const next =
			keys === "all" ? lines.map((l) => l.id) : [...keys].map(String);
		const set = new Set(next);
		setOrder((o) => [
			...o.filter((id) => set.has(id)),
			...next.filter((id) => !o.includes(id)),
		]);
		setLineError(null);
	};

	const columns: Column<RefundLine>[] = [
		{
			id: "description",
			name: "Description",
			isRowHeader: true,
			wrap: true,
			render: (l) => l.description,
		},
		{
			id: "invoice",
			name: "Invoice #",
			width: 112,
			render: (l) => {
				const fee =
					l.kind === "fee" ? fees.find((f) => f.id === l.id) : undefined;
				const cost =
					l.kind === "cost" ? costs.find((c) => c.id === l.id) : undefined;
				const inv = invoices.find(
					(i) => i.id === (fee?.fkInvoiceID ?? cost?.fkInvoiceID),
				);
				return inv ? (
					<Mono>{inv.InvoiceNumber}</Mono>
				) : (
					<span className="text-fg-muted">Uninvoiced</span>
				);
			},
		},
		{
			id: "paid",
			name: isBadDebt ? "Owing" : "Paid",
			width: 120,
			align: "right",
			render: (l) => <MoneyCell value={l.paid} />,
		},
		{
			id: "maximum",
			name: "Maximum",
			width: 120,
			align: "right",
			render: (l) => <MoneyCell value={l.max} />,
		},
		{
			id: "amount",
			name: "Amount of Refund",
			width: 160,
			align: "right",
			render: (l) =>
				selected.has(l.id) ? (
					<NumberField
						className="[&>div:first-child]:sr-only"
						data-testid={`input-payments-refund-amount-${l.id}`}
						formatOptions={CAD}
						isReadOnly={isBadDebt}
						label={`Amount of refund for ${l.description}`}
						minValue={0}
						onChange={(v) => {
							setAmounts((a) => ({ ...a, [l.id]: Number.isNaN(v) ? 0 : v }));
							setLineError(null);
						}}
						value={amountOf(l.id)}
					/>
				) : null,
		},
	];

	const submit = () => {
		const missing: FieldErrorRef[] = [];
		const text: Record<string, string> = {};
		const need = (cond: boolean, field: string, label: string) => {
			if (cond) missing.push({ field, label });
		};
		need(!ticket, F.ticket, "Offence #");
		need(!isBadDebt && mode === null, F.options, "Options on Billing");
		need(reason === null, F.reason, "Reason for Refund");
		need(typeId === null, F.payType, "Payment Type");
		need(isChequeRefund && cheque.trim() === "", F.cheque, "Cheque #");
		need(officeId === null, F.office, "Office");
		need(accountId === null, F.account, "Account");
		setFieldText(text);
		setLineError(null);
		if (missing.length) {
			setErrors(missing);
			return;
		}
		setErrors([]);
		if (
			!ticket ||
			!client ||
			!kase ||
			!typeId ||
			!officeId ||
			!accountId ||
			!reason
		)
			return;
		if (chosenIds.length === 0) {
			setLineError(msg("MSG_GLOBAL_E25"));
			setErrors([{ field: F.lines, label: "Items to Refund" }]);
			return;
		}
		for (const id of chosenIds) {
			const l = lineById.get(id) as RefundLine;
			const a = amountOf(id);
			if (!(a > 0)) {
				setLineError(msg("MSG_GLOBAL_E23"));
				return;
			}
			if (!isBadDebt && a > l.max + 0.004) {
				setLineError(
					parts("MSG_PAY_E05", [`${l.description}, ${formatMoney(l.max)}`]),
				);
				return;
			}
		}
		if (isChequeRefund) {
			const norm = (s: string) => s.replace(/\s+/g, "").toLowerCase();
			const dup = payments.find(
				(p) =>
					p.ChequeNumber &&
					norm(p.ChequeNumber) === norm(cheque) &&
					p.fkBankAccountID === String(accountId) &&
					!p.ynVoid,
			);
			if (dup) {
				setFieldText({
					[F.cheque]: parts("MSG_PAY_E06", [
						`${dup.RecordType === "refund" ? "Refund" : "Payment"} of ${formatMoney(dup.Amount)}`,
					]),
				});
				setErrors([{ field: F.cheque, label: "Cheque #" }]);
				return;
			}
		}

		const total = roundHalfEven(
			chosenIds.reduce((s, id) => s + amountOf(id), 0),
		);
		const now = new Date();
		const pad = (n: number) => String(n).padStart(2, "0");
		const before = roundHalfEven(
			fees.reduce((s, f) => s + feeOwing(f), 0) +
				costs.reduce((s, c) => s + costOwing(c), 0),
		);
		const snap = isBadDebt
			? undefined
			: createSnapShot({
					fkTicketID: ticket.id,
					FileName: 9000 + payments.length,
					FileNameFull: `refund-${9000 + payments.length}.pdf`,
					ReportName: "Refund Receipt",
					ReportCode: "refund-general",
					DateCreated: localDate(),
					TimeCreated: `${pad(now.getHours())}:${pad(now.getMinutes())}`,
					ynIsPDF: true,
					ynArchived: false,
					fkUserID: userId,
					ynDeleted: false,
				});
		const removeBalance = isBadDebt || mode === "RemoveBalance";
		const payment = createPayment({
			RecordType: isBadDebt ? "bad-debt" : "refund",
			fkTicketID: ticket.id,
			fkClientID: ticket.fkClientID,
			Date: localDate(),
			DateTimeStamp: `${localDate()}T${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`,
			Amount: isBadDebt ? 0 : -total,
			fkPaymentTypeID: String(typeId),
			ChequeNumber: isChequeRefund ? cheque.trim() : undefined,
			RefundType: isBadDebt ? "Bad Debt" : "Refund",
			RefundReason: reason as PaymentRefundReason,
			BalanceMode: removeBalance ? "RemoveBalance" : "LeaveBalance",
			OldBalance: before,
			Balance: isBadDebt
				? 0
				: roundHalfEven(before + (removeBalance ? 0 : total)),
			TNR: isBadDebt ? -total : undefined,
			TNS: isBadDebt ? 0 : undefined,
			fkSnapshotID: snap?.id,
			fkOfficeReceivingPaymentID: String(officeId),
			fkBankAccountID: String(accountId),
			ynVoid: false,
			ynNSF: false,
			fkUserID: userId,
		});
		createPaymentTickets({ fkPaymentID: payment.id, fkTicketID: ticket.id });

		chosenIds.forEach((id, index) => {
			const l = lineById.get(id) as RefundLine;
			const a = amountOf(id);
			const fee = l.kind === "fee" ? fees.find((f) => f.id === id) : undefined;
			const cost =
				l.kind === "cost" ? costs.find((c) => c.id === id) : undefined;
			const owingNow = fee ? feeOwing(fee) : (cost?.Balance ?? 0);
			// Refund: the amount comes back as owing; Remove balance then writes the whole owing off.
			const owingAfter = isBadDebt ? 0 : roundHalfEven(owingNow + a);
			const record = {
				fkPaymentID: payment.id,
				PreviousBalance: owingNow,
				PaymentOrder: index + 1,
				AmountPaid: isBadDebt ? 0 : -a,
				NewBalance: removeBalance ? 0 : owingAfter,
			};
			if (fee) {
				createPaymentBillable({ ...record, fkBillableID: id });
				updateTicketBillable(id, {
					TotalPaid: roundHalfEven(fee.TotalPaid - (isBadDebt ? 0 : a)),
					WriteOffAmount: removeBalance
						? roundHalfEven(fee.WriteOffAmount + (isBadDebt ? a : owingAfter))
						: fee.WriteOffAmount,
				});
			} else if (cost) {
				createPaymentCost({ ...record, fkCostID: id });
				const balance = roundHalfEven(cost.Balance + (isBadDebt ? 0 : a));
				updateCost(id, {
					Balance: removeBalance ? 0 : balance,
					WriteOffAmount: removeBalance
						? roundHalfEven(cost.WriteOffAmount + (isBadDebt ? a : balance))
						: cost.WriteOffAmount,
				});
			}
		});
		logAudit({
			entity: "Payment",
			recordId: payment.id,
			action: "Created",
			userId,
		});
		toast.success(isBadDebt ? "Bad Debt recorded" : "Refund recorded");
		onFinish();
	};

	const refundTypes = types.filter(
		(t) => t.ynRefund && t.ynIsActive && !t.ynDeleted,
	);
	const noLines = ticket !== undefined && lines.length === 0;

	return (
		<FormDialog
			errors={errors}
			isOpen
			onOpenChange={(open) => {
				if (!open) {
					setErrors([]);
					onFinish();
				}
			}}
			onSubmit={submit}
			slug={SLUG}
			submitLabel={isBadDebt ? "Process Bad Debt" : "Process Refund"}
			title={`Refund Form${ticket ? ` · ${ticket.POT}` : ""}${client ? ` · ${client.FirstName ? `${client.Lastname}, ${client.FirstName}` : client.Lastname}` : ""}`}
		>
			<FormSection title="Refund">
				{!ticketParam ? (
					<FieldSpan span={6}>
						<ComboBox
							data-testid={F.ticket}
							isInvalid={invalid(F.ticket)}
							isRequired
							label="Offence #"
							onSelectionChange={(k) => {
								clearError(F.ticket);
								chooseTicket(k);
							}}
							options={ticketOptions}
							placeholder="Search by offence # or client"
							selectedKey={ticketId}
						/>
					</FieldSpan>
				) : null}
				<FieldSpan span={3}>
					<Select
						data-testid={F.type}
						isRequired
						label="Refund Type"
						onChange={chooseType}
						options={[
							{ id: "Refund", label: "Refund" },
							{ id: "Bad Debt", label: "Bad Debt" },
						]}
						value={refundType}
					/>
				</FieldSpan>
				{
					<FieldSpan span={6}>
						{lineError ? (
							<div className="mb-3">
								<Banner
									data-testid="banner-payments-refund-lines"
									role="alert"
									tone="danger"
								>
									{lineError}
								</Banner>
							</div>
						) : null}
						{noLines ? (
							<p
								className="text-body text-fg-muted"
								data-testid="payments-refund-no-lines"
							>
								{isBadDebt
									? "Nothing is owing on this offence."
									: "No paid lines on this offence."}
							</p>
						) : (
							<div data-required="true">
								<DataTable
									aria-label="Items to Refund"
									columns={columns}
									data-testid={F.lines}
									dependencies={[order, amounts, isBadDebt]}
									empty={
										<p
											className="text-body text-fg-muted py-4 text-center"
											data-testid="payments-refund-lines-empty"
										>
											Select an offence first.
										</p>
									}
									getRowId={(l) => l.id}
									onSelectionChange={changeSelection}
									rowDataAttrs={(l) => ({
										"data-row": "refund-line",
										"data-line-id": l.id,
									})}
									rows={lines}
									selectedKeys={selected}
									selectionMode="multiple"
								/>
							</div>
						)}
					</FieldSpan>
				}
			</FormSection>
			<FormSection title="Payment">
				<FieldSpan span={3}>
					<Select
						data-testid={F.options}
						description={
							isBadDebt ? "Bad Debt always removes the balance." : undefined
						}
						isDisabled={isBadDebt}
						isInvalid={invalid(F.options)}
						isRequired={!isBadDebt}
						label="Options on Billing"
						onChange={(k) => {
							clearError(F.options);
							setMode(k);
						}}
						options={(["LeaveBalance", "RemoveBalance"] as const).map((v) => ({
							id: v,
							label: PaymentBalanceModeLabels[v],
						}))}
						value={mode}
					/>
				</FieldSpan>
				<FieldSpan span={3}>
					<Select
						data-testid={F.reason}
						isInvalid={invalid(F.reason)}
						isRequired
						label="Reason for Refund"
						onChange={(k) => {
							clearError(F.reason);
							setReason(k);
						}}
						options={PaymentRefundReasonValues.map((v) => ({
							id: v,
							label: v,
						}))}
						value={reason}
					/>
				</FieldSpan>
				<FieldSpan span={3}>
					<Select
						data-testid={F.payType}
						isInvalid={invalid(F.payType)}
						isRequired
						label="Payment Type"
						onChange={(k) => {
							clearError(F.payType);
							setTypeId(k);
						}}
						options={refundTypes.map((t) => ({
							id: t.id,
							label: t.Description,
						}))}
						value={typeId}
					/>
				</FieldSpan>
				<FieldSpan span={3}>
					<TextField
						data-testid={F.cheque}
						description={
							isChequeRefund ? undefined : "Only for cheque refunds."
						}
						error={fieldText[F.cheque]}
						isDisabled={!isChequeRefund}
						isInvalid={invalid(F.cheque)}
						isRequired={isChequeRefund}
						label="Cheque #"
						maxLength={10}
						onChange={(v) => {
							clearError(F.cheque);
							setFieldText({});
							setCheque(v);
						}}
						value={cheque}
					/>
				</FieldSpan>
				<FieldSpan span={3}>
					<Select
						data-testid={F.office}
						isInvalid={invalid(F.office)}
						isRequired
						label="Office"
						onChange={(k) => {
							clearError(F.office);
							setOfficeId(k);
						}}
						options={offices
							.filter(
								(o) => !o.ynDeleted && (o.ynIsActive || o.id === officeId),
							)
							.map((o) => ({ id: o.id, label: o.OfficeName }))}
						value={officeId}
					/>
				</FieldSpan>
				<FieldSpan span={3}>
					<Select
						data-testid={F.account}
						isInvalid={invalid(F.account)}
						isRequired
						label="Account"
						onChange={(k) => {
							clearError(F.account);
							setAccountId(k);
						}}
						options={generalAccounts.map((a) => ({
							id: a.id,
							label: a.AccountName,
						}))}
						value={accountId}
					/>
				</FieldSpan>
			</FormSection>
		</FormDialog>
	);
}
