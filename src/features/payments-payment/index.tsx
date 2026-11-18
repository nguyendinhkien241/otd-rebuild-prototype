"use client";

import { parseDate } from "@internationalized/date";
import { useRouter } from "next/navigation";
import {
	cloneElement,
	type ReactElement,
	useEffect,
	useMemo,
	useRef,
	useState,
} from "react";
import { useBankAccounts } from "@/entities/bank-account";
import { useBankAccountReconcileds } from "@/entities/bank-account-reconciled";
import { useBankTypes } from "@/entities/bank-type";
import { useBillableItems } from "@/entities/billable-item";
import { useCases } from "@/entities/case";
import { clientTitleName, useClients } from "@/entities/client";
import { useCosts } from "@/entities/cost";
import { useInvoices } from "@/entities/invoice";
import { useOffices } from "@/entities/office";
import {
	type PaymentCreditCardType,
	PaymentCreditCardTypeLabels,
	PaymentCreditCardTypeValues,
	usePayments,
} from "@/entities/payment";
import { usePaymentBillables } from "@/entities/payment-billable";
import { usePaymentCosts } from "@/entities/payment-cost";
import { usePaymentTypes } from "@/entities/payment-type";
import { openSnapshot } from "@/entities/snap-shot";
import { useTaxRates } from "@/entities/tax-rate";
import { useTickets } from "@/entities/ticket";
import { useTicketBillables } from "@/entities/ticket-billable";
import { useUsers } from "@/entities/user";
import { formatMoney, localDate } from "@/shared/lib/format";
import { MESSAGE_PARTS, type MessageCode, msg } from "@/shared/lib/messages";
import { lastReconciledDate } from "@/shared/lib/reconcile";
import { useSession } from "@/shared/lib/session";
import {
	capDiscount,
	caseIssuedTotal,
	costOwing,
	feeOwing,
	isBeforeCap,
	roundHalfEven,
	ticketOwing,
} from "@/shared/lib/ticket-money";
import { useDialogParam } from "@/shared/lib/use-dialog-param";
import {
	Banner,
	CAD,
	type Column,
	ComboBox,
	DataTable,
	DatePicker,
	type DateValue,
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
	type Selection,
	TextField,
	toast,
} from "@/shared/ui";
import {
	type ChosenLine,
	type OverpayChoice,
	recordPayment,
	savePaymentEdit,
} from "./save";

const SLUG = "payments-payment";

const F = {
	ticket: "input-payments-payment-ticket",
	lines: "tbl-payments-payment-lines",
	amount: "input-payments-payment-amount",
	type: "select-payments-payment-type",
	card: "select-payments-payment-card-type",
	cheque: "input-payments-payment-name-on-cheque",
	chequeDate: "input-payments-payment-cheque-date",
	from: "input-payments-payment-received-from",
	office: "select-payments-payment-office",
	account: "select-payments-payment-account",
	date: "input-payments-payment-date",
	reason: "input-payments-payment-reason",
	overpay: "input-payments-payment-overpayment",
} as const;

export interface PaymentsPaymentDialogProps {
	/** `&ticket=<id>`: the offence is known, the dialog has no "Offence #" field. */
	ticketId?: string;
	/** `&payment=<id>`: edit that receipt (ROLE-ADMIN). */
	paymentId?: string;
	/** `&returnTo=<path>`: where Save and Cancel go back to. Only a path inside the app is accepted. */
	returnTo?: string;
}

/** Message with insert points (MESSAGE_PARTS): the parts joined with the given values. */
function parts(code: MessageCode, values: string[]): string {
	let k = 0;
	return (MESSAGE_PARTS[code] ?? [])
		.map((p) => (p === null ? (values[k++] ?? "") : p))
		.join(" ")
		.replace(/\s+([.,)])/g, "$1")
		.replace(/\(\s+/g, "(");
}

interface OwingLine {
	id: string;
	kind: "fee" | "cost";
	description: string;
	invoiceNumber: number | undefined;
	uninvoiced: boolean;
	beforeCap: boolean;
	/** Amount owing; for a selected Uninvoiced fee line the trial amount after the CAP (REQ-BIL-07). */
	owing: number;
}

/** Receive a payment of a client for one offence and allocate it to the lines owing (SCR-PAY-01, REQ-PAY-01).
 *  Opens with `?dialog=payments-payment[&ticket=<id>|&payment=<id>][&returnTo=<path>]`. */
export function PaymentsPaymentDialog(props: PaymentsPaymentDialogProps) {
	const dialog = useDialogParam(SLUG, {
		clear: ["ticket", "payment", "returnTo"],
	});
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
		<PaymentDialogBody
			key={`${props.paymentId ?? ""}|${props.ticketId ?? ""}`}
			onFinish={finish}
			paymentId={props.paymentId}
			ticketId={props.ticketId}
		/>
	);
}

function PaymentDialogBody({
	ticketId: ticketParam,
	paymentId,
	onFinish,
}: {
	ticketId?: string;
	paymentId?: string;
	onFinish: () => void;
}) {
	const session = useSession();
	const userId = session?.id ?? "";
	const isAdmin = session?.role === "ROLE-ADMIN";
	const users = useUsers();
	const payments = usePayments();
	const tickets = useTickets();
	const clients = useClients();
	const cases = useCases();
	const allFees = useTicketBillables();
	const allCosts = useCosts();
	const invoices = useInvoices();
	const taxRates = useTaxRates();
	const items = useBillableItems();
	const paymentBillables = usePaymentBillables();
	const paymentCosts = usePaymentCosts();
	const types = usePaymentTypes();
	const accounts = useBankAccounts();
	const bankTypes = useBankTypes();
	const offices = useOffices();
	const reconciled = useBankAccountReconcileds();

	const existing = paymentId
		? payments.find((p) => p.id === paymentId)
		: undefined;
	const editing = existing !== undefined;

	// Opened by URL for a receipt that cannot be edited (or by Staff): the dialog closes at once.
	const editBlock = !paymentId
		? undefined
		: !existing
			? "MSG_GLOBAL_E05"
			: existing.RecordType === "trust-fee"
				? "MSG_PAY_E13"
				: existing.RecordType !== "general-receipt" ||
						existing.ynVoid ||
						existing.ynNSF
					? "MSG_PAY_E17"
					: existing.fkDepositID
						? "MSG_GLOBAL_E06"
						: undefined;
	const closing = useRef(false);
	useEffect(() => {
		if (closing.current) return;
		if (paymentId && !isAdmin) {
			closing.current = true;
			onFinish();
		} else if (editBlock) {
			closing.current = true;
			toast.error(msg(editBlock as MessageCode));
			onFinish();
		}
	}, [paymentId, isAdmin, editBlock, onFinish]);

	const generalType = bankTypes.find((b) => b.SystemCode === "general")?.id;
	const generalAccounts = accounts.filter(
		(a) =>
			a.fkBankTypeID === generalType &&
			!a.ynDeleted &&
			(a.ynIsActive || a.id === existing?.fkBankAccountID),
	);
	const typeOptions = types
		.filter(
			(t) =>
				!t.ynRefund &&
				!t.ynDeleted &&
				(t.ynIsActive || t.id === existing?.fkPaymentTypeID),
		)
		.map((t) => ({ id: t.id, label: t.Description }));
	const me = users.find((u) => u.id === userId);

	// Net amount of this receipt on each line before an edit.
	const previous = useMemo(() => {
		const m = new Map<string, number>();
		if (!existing) return m;
		for (const r of paymentBillables)
			if (r.fkPaymentID === existing.id)
				m.set(r.fkBillableID, (m.get(r.fkBillableID) ?? 0) + r.AmountPaid);
		for (const r of paymentCosts)
			if (r.fkPaymentID === existing.id)
				m.set(r.fkCostID, (m.get(r.fkCostID) ?? 0) + r.AmountPaid);
		for (const [k, v] of m) if (v <= 0.004) m.delete(k);
		return m;
	}, [existing, paymentBillables, paymentCosts]);

	const [ticketId, setTicketId] = useState<Key | null>(
		ticketParam ?? existing?.fkTicketID ?? null,
	);
	const [order, setOrder] = useState<string[]>(() => [...previous.keys()]);
	const [alloc, setAlloc] = useState<Record<string, number>>(() =>
		Object.fromEntries(previous),
	);
	const [amountInput, setAmountInput] = useState<number>(
		existing?.Amount ?? Number.NaN,
	);
	const [autoAmount, setAutoAmount] = useState(!existing);
	const firstAccount = generalAccounts.find((a) => a.ynIsActive)?.id ?? null;
	const [typeId, setTypeId] = useState<Key | null>(
		existing?.fkPaymentTypeID ?? null,
	);
	const [card, setCard] = useState<Key | null>(
		existing?.CreditCardType ?? null,
	);
	const [nameOnCheque, setNameOnCheque] = useState(
		existing?.NameOnCheque ?? "",
	);
	const [chequeDate, setChequeDate] = useState<DateValue | null>(
		existing?.ChequeDate ? parseDate(existing.ChequeDate) : null,
	);
	const [receivedFrom, setReceivedFrom] = useState(
		existing?.PaymentReceivedFrom ?? "",
	);
	const [officeId, setOfficeId] = useState<Key | null>(
		existing?.fkOfficeReceivingPaymentID ?? me?.fkOfficeID ?? null,
	);
	const [accountId, setAccountId] = useState<Key | null>(
		existing?.fkBankAccountID ?? firstAccount,
	);
	const [date, setDate] = useState<DateValue | null>(
		parseDate(existing?.Date ?? localDate()),
	);
	const [reason, setReason] = useState("");
	const [choice, setChoice] = useState<OverpayChoice | null>(null);
	const [errors, setErrors] = useState<FieldErrorRef[]>([]);
	const [done, setDone] = useState(false);
	const frozen = useRef<ReactElement<{ isPending?: boolean }> | null>(null);
	const clearError = (field: string) =>
		setErrors((e) =>
			e.some((x) => x.field === field) ? e.filter((x) => x.field !== field) : e,
		);
	const [fieldText, setFieldText] = useState<Record<string, string>>({});
	const [allocError, setAllocError] = useState<string | null>(null);
	const invalid = (field: string) => errors.some((e) => e.field === field);

	const typeCode = types.find((t) => t.id === typeId)?.SystemCode;
	const isCard = typeCode === "credit_card";
	const chequeLike = typeCode === "cheque" || (typeId !== null && !typeCode);

	const ticket = tickets.find((t) => t.id === ticketId);
	const client = ticket
		? clients.find((c) => c.id === ticket.fkClientID)
		: undefined;
	const kase = ticket
		? cases.find((c) => c.id === ticket.fkTicketFileNumberID)
		: undefined;
	const gone = ticket !== undefined && (ticket.ynDeleted || client?.ynDeleted);
	useEffect(() => {
		if (gone && ticketParam && !closing.current) {
			closing.current = true;
			toast.error(msg("MSG_GLOBAL_E05"));
			onFinish();
		}
	}, [gone, ticketParam, onFinish]);

	const clientLabel = client
		? client.FirstName
			? `${client.Lastname}, ${client.FirstName}`
			: client.Lastname
		: "";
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
	const caseTicketIds = useMemo(
		() =>
			kase
				? tickets
						.filter((t) => t.fkTicketFileNumberID === kase.id && !t.ynDeleted)
						.map((t) => t.id)
				: [],
		[kase, tickets],
	);

	// Trial amount of the selected Uninvoiced fee lines after the CAP (REQ-BIL-07, BR-BIL-09).
	const selected = useMemo(() => new Set(order), [order]);
	const trial = useMemo(() => {
		const lines = fees.filter((f) => selected.has(f.id) && !f.fkInvoiceID);
		if (!kase || lines.length === 0)
			return new Map<string, { Total: number }>();
		const capCase = {
			FeeTotal: kase.FeeTotal,
			ynDisableCappedBilling: kase.ynDisableCappedBilling,
		};
		return new Map(
			capDiscount(
				lines,
				capCase,
				caseIssuedTotal(caseTicketIds, allFees, invoices),
				taxRates,
			).map((r) => [r.id, r] as const),
		);
	}, [fees, selected, kase, caseTicketIds, allFees, invoices, taxRates]);

	const lines = useMemo<OwingLine[]>(() => {
		const itemName = (id: string) =>
			items.find((i) => i.id === id)?.Description ?? "Billable";
		const invoiceNumber = (id: string | undefined) =>
			id ? invoices.find((i) => i.id === id)?.InvoiceNumber : undefined;
		const feeLines = [...fees]
			.sort((a, b) => a.DateCompleted.localeCompare(b.DateCompleted))
			.filter(
				(f) =>
					(feeOwing(f) + (previous.get(f.id) ?? 0) > 0.004 ||
						previous.has(f.id)) &&
					(!editing || f.fkInvoiceID),
			)
			.map<OwingLine>((f) => {
				const cap = trial.get(f.id);
				return {
					id: f.id,
					kind: "fee",
					description: itemName(f.fkBillableItemID),
					invoiceNumber: invoiceNumber(f.fkInvoiceID),
					uninvoiced: !f.fkInvoiceID,
					beforeCap: isBeforeCap(f),
					owing: cap
						? Math.max(
								0,
								roundHalfEven(cap.Total - f.TotalPaid - f.WriteOffAmount),
							)
						: roundHalfEven(feeOwing(f) + (previous.get(f.id) ?? 0)),
				};
			});
		const costLines = costs
			.filter(
				(c) =>
					(costOwing(c) + (previous.get(c.id) ?? 0) > 0.004 ||
						previous.has(c.id)) &&
					(!editing || c.fkInvoiceID),
			)
			.map<OwingLine>((c) => ({
				id: c.id,
				kind: "cost",
				description: c.Description,
				invoiceNumber: invoiceNumber(c.fkInvoiceID),
				uninvoiced: !c.fkInvoiceID,
				beforeCap: false,
				owing: roundHalfEven(costOwing(c) + (previous.get(c.id) ?? 0)),
			}));
		return [...feeLines, ...costLines];
	}, [fees, costs, items, invoices, previous, trial, editing]);

	const lineById = useMemo(
		() => new Map(lines.map((l) => [l.id, l] as const)),
		[lines],
	);
	const chosenIds = order.filter((id) => lineById.has(id));
	const selectedOwing = roundHalfEven(
		chosenIds.reduce((s, id) => s + (lineById.get(id)?.owing ?? 0), 0),
	);

	// Default allocation: fill the lines in the order chosen with what is left of the amount received.
	const defaults = useMemo(() => {
		const m = new Map<string, number>();
		let left =
			autoAmount || Number.isNaN(amountInput)
				? Number.POSITIVE_INFINITY
				: amountInput;
		for (const id of chosenIds) {
			const owing = lineById.get(id)?.owing ?? 0;
			const d = roundHalfEven(Math.max(0, Math.min(owing, left)));
			m.set(id, d);
			left = roundHalfEven(left - d);
		}
		return m;
	}, [chosenIds, lineById, autoAmount, amountInput]);
	const allocOf = (id: string) => alloc[id] ?? defaults.get(id) ?? 0;
	const sumAlloc = roundHalfEven(
		chosenIds.reduce((s, id) => s + allocOf(id), 0),
	);
	const amount = autoAmount
		? chosenIds.length === 0
			? Number.NaN
			: sumAlloc
		: amountInput;
	const overpay =
		!editing && !Number.isNaN(amount) && amount > selectedOwing + 0.004;
	const nothingOwing = ticket !== undefined && lines.length === 0;

	const chooseTicket = (k: Key | null) => {
		setTicketId(k);
		setOrder([]);
		setAlloc({});
		setAllocError(null);
		setChoice(null);
	};

	const changeSelection = (keys: Selection) => {
		const next =
			keys === "all" ? lines.map((l) => l.id) : [...keys].map(String);
		const nextSet = new Set(next);
		clearError(F.lines);
		setOrder((o) => [
			...o.filter((id) => nextSet.has(id)),
			...next.filter((id) => !o.includes(id)),
		]);
		setAlloc((a) =>
			Object.fromEntries(Object.entries(a).filter(([id]) => nextSet.has(id))),
		);
		setAllocError(null);
	};

	const chooseType = (k: Key | null) => {
		setTypeId(k);
		const code = types.find((t) => t.id === k)?.SystemCode;
		if (!editing) {
			const cardAccount = generalAccounts.find((a) => a.id === "bka-0002");
			setAccountId(
				(code === "credit_card" || code === "debit") && cardAccount
					? cardAccount.id
					: firstAccount,
			);
		}
		if (code !== "credit_card") setCard(null);
		if (code === "cheque" || code === undefined) return;
		setNameOnCheque("");
		setChequeDate(null);
	};

	const columns: Column<OwingLine>[] = [
		{
			id: "description",
			name: "Description",
			isRowHeader: true,
			wrap: true,
			render: (l) => (
				<>
					{l.description}
					{l.beforeCap && !selected.has(l.id) ? (
						<span className="text-caption text-fg-muted ml-2">before CAP</span>
					) : null}
				</>
			),
		},
		{
			id: "invoice",
			name: "Invoice #",
			width: 112,
			render: (l) =>
				l.invoiceNumber !== undefined ? (
					<Mono>{l.invoiceNumber}</Mono>
				) : (
					<span className="text-fg-muted">Uninvoiced</span>
				),
		},
		{
			id: "owing",
			name: "Balance Owing",
			width: 136,
			align: "right",
			render: (l) => <MoneyCell owing value={l.owing} />,
		},
		{
			id: "allocated",
			name: "Amount Allocated",
			width: 160,
			align: "right",
			render: (l) =>
				selected.has(l.id) ? (
					<NumberField
						className="[&>div:first-child]:sr-only"
						data-testid={`input-payments-payment-allocated-${l.id}`}
						formatOptions={CAD}
						isDisabled={choice === "owing-and-trust"}
						label={`Amount allocated to ${l.description}`}
						minValue={0}
						onChange={(v) => {
							setAlloc((a) => ({ ...a, [l.id]: Number.isNaN(v) ? 0 : v }));
							setAllocError(null);
						}}
						value={choice === "owing-and-trust" ? l.owing : allocOf(l.id)}
					/>
				) : null,
		},
	];

	const submit = () => {
		if (done) return;
		const missing: FieldErrorRef[] = [];
		const text: Record<string, string> = {};
		const need = (cond: boolean, field: string, label: string) => {
			if (cond) missing.push({ field, label });
		};
		need(ticket === undefined, F.ticket, "Offence #");
		if (Number.isNaN(amount)) need(true, F.amount, "Amount of Payment");
		else if (amount <= 0) {
			need(true, F.amount, "Amount of Payment");
			text[F.amount] = msg("MSG_GLOBAL_E23");
		}
		need(typeId === null, F.type, "Payment Type");
		need(isCard && card === null, F.card, "Card Type");
		need(officeId === null, F.office, "Office");
		need(accountId === null, F.account, "Account");
		const dateText = date?.toString();
		if (!date) need(true, F.date, "Date");
		else if (dateText && dateText > localDate()) {
			need(true, F.date, "Date");
			text[F.date] = msg("MSG_GLOBAL_E29");
		} else if (accountId !== null && dateText) {
			const account = accounts.find((a) => a.id === accountId);
			const last = account
				? lastReconciledDate(account, reconciled)
				: undefined;
			if (last && dateText <= last) {
				need(true, F.date, "Date");
				text[F.date] = parts("MSG_GLOBAL_E27", [last]);
			}
		}
		need(editing && reason.trim() === "", F.reason, "Reason for change");
		need(overpay && choice === null, F.overpay, "Overpayment choice");
		setFieldText(text);
		setAllocError(null);
		if (missing.length) {
			setErrors(missing);
			return;
		}
		setErrors([]);
		if (
			!ticket ||
			!kase ||
			!client ||
			!typeId ||
			!officeId ||
			!accountId ||
			!date
		)
			return;

		const allTrust = overpay && choice === "all-trust";
		if (!allTrust) {
			if (chosenIds.length === 0) {
				setAllocError(msg("MSG_GLOBAL_E25"));
				setErrors([
					{ field: F.lines, label: "Billables and Disbursements Owing" },
				]);
				return;
			}
			if (!(overpay && choice === "owing-and-trust")) {
				for (const id of chosenIds) {
					const l = lineById.get(id);
					if (l && allocOf(id) > l.owing + 0.004) {
						setAllocError(
							parts("MSG_PAY_E16", [
								`${l.description}, ${formatMoney(l.owing)}`,
							]),
						);
						return;
					}
				}
				if (Math.abs(sumAlloc - amount) > 0.004) {
					setAllocError(msg("MSG_GLOBAL_E30"));
					return;
				}
			}
		}
		const chosen: ChosenLine[] = chosenIds.map((id) => {
			const l = lineById.get(id) as OwingLine;
			return {
				id,
				kind: l.kind,
				owing: l.owing,
				alloc: overpay && choice === "owing-and-trust" ? l.owing : allocOf(id),
				description: l.description,
			};
		});
		const chequeOn =
			chequeLike && chequeDate ? chequeDate.toString() : undefined;

		if (existing) {
			savePaymentEdit({
				payment: existing,
				ticketFees: fees,
				ticketCosts: costs,
				previous,
				lines: chosen,
				nameOnCheque: chequeLike ? nameOnCheque : "",
				chequeDate: chequeOn,
				receivedFrom,
				officeId: String(officeId),
				date: date.toString(),
				reason: reason.trim(),
				userId,
			});
			toast.success("Payment saved");
			setDone(true);
			onFinish();
			return;
		}

		const result = recordPayment({
			ticket,
			kase,
			clientName: clientLabel,
			fees,
			costs,
			allFees,
			invoices,
			taxRates,
			caseTicketIds,
			lines: chosen,
			amount,
			choice: overpay ? (choice ?? undefined) : undefined,
			typeId: String(typeId),
			typeCode,
			cardType: isCard ? (card as PaymentCreditCardType) : undefined,
			nameOnCheque: chequeLike ? nameOnCheque : "",
			chequeDate: chequeOn,
			receivedFrom,
			officeId: String(officeId),
			accountId: String(accountId),
			date: date.toString(),
			userId,
		});
		if ("error" in result) {
			toast.error(msg(result.error as MessageCode));
			return;
		}
		toast.success(
			result.trustOnly
				? `Trust receipt ${result.receiptNumber} recorded`
				: `Receipt ${result.receiptNumber} recorded`,
		);
		openSnapshot(result.snapshotId);
		setDone(true);
		onFinish();
	};

	const lockedNote = "Void and re-enter the payment to change this.";
	const accountOptions = generalAccounts.map((a) => ({
		id: a.id,
		label: a.AccountName,
	}));
	const title = `${editing ? "Edit Payment" : "Payment Form"}${ticket ? `: ${ticket.POT}` : client ? `: ${clientTitleName(client)}` : ""}`;

	const node = (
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
			submitLabel={editing ? "Save" : "Process Payment"}
			title={title}
		>
			<FormSection title="Billables and Disbursements Owing">
				{!ticketParam && !editing ? (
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
				{
					<FieldSpan span={6}>
						{allocError ? (
							<div className="mb-3">
								<Banner
									data-testid="banner-payments-payment-alloc"
									role="alert"
									tone="danger"
								>
									{allocError}
								</Banner>
							</div>
						) : null}
						{nothingOwing ? (
							<p
								className="text-body text-fg-muted"
								data-testid="payments-payment-nothing-owing"
							>
								Nothing is owing on this offence. The payment can only go to
								Trust.
							</p>
						) : (
							<div data-required="true">
								<DataTable
									aria-label="Billables and Disbursements Owing"
									columns={columns}
									data-testid={F.lines}
									dependencies={[order, alloc, amountInput, autoAmount, choice]}
									empty={
										<p
											className="text-body text-fg-muted py-4 text-center"
											data-testid="payments-payment-lines-empty"
										>
											Select an offence first.
										</p>
									}
									getRowId={(l) => l.id}
									onSelectionChange={changeSelection}
									rowDataAttrs={(l) => ({
										"data-row": "owing-line",
										"data-line-id": l.id,
									})}
									rows={lines}
									selectedKeys={selected}
									selectionMode="multiple"
								/>
							</div>
						)}
						{ticket && !nothingOwing ? (
							<p
								className="text-body text-fg-2 mt-3 tabular-nums"
								data-testid="payments-payment-totals"
							>
								Ticket owing {formatMoney(ticketOwing(fees, costs))}
								{chosenIds.length > 0 ? (
									<>
										{" · "}Allocated {formatMoney(sumAlloc)} of{" "}
										{Number.isNaN(amount) ? "$0.00" : formatMoney(amount)}{" "}
										received
									</>
								) : null}
							</p>
						) : null}
					</FieldSpan>
				}
			</FormSection>
			<FormSection title="Payment">
				{editing ? (
					<>
						<FieldSpan span={6}>
							<TextField
								data-testid={F.reason}
								isInvalid={invalid(F.reason)}
								isRequired
								label="Reason for change"
								multiline
								onChange={(v) => {
									clearError(F.reason);
									setReason(v);
								}}
								value={reason}
							/>
						</FieldSpan>
						<FieldSpan span={6}>
							<p
								className="text-caption text-fg-muted"
								data-testid="payments-payment-locked-note"
							>
								Amount of Payment, Payment Type and Account cannot be changed.{" "}
								{lockedNote}
							</p>
						</FieldSpan>
					</>
				) : null}
				<FieldSpan span={2}>
					<NumberField
						data-testid={F.amount}
						error={fieldText[F.amount]}
						formatOptions={CAD}
						isDisabled={editing}
						isInvalid={invalid(F.amount)}
						isRequired
						label="Amount of Payment"
						onChange={(v) => {
							clearError(F.amount);
							setFieldText((t) => ({ ...t, [F.amount]: "" }));
							setAutoAmount(false);
							setAmountInput(v);
							setAlloc({});
							setAllocError(null);
						}}
						value={amount}
					/>
				</FieldSpan>
				<FieldSpan span={2}>
					<Select
						data-testid={F.type}
						isDisabled={editing}
						isInvalid={invalid(F.type)}
						isRequired
						label="Payment Type"
						onChange={(k) => {
							clearError(F.type);
							chooseType(k);
						}}
						options={typeOptions}
						value={typeId}
					/>
				</FieldSpan>
				<FieldSpan span={2}>
					<Select
						data-testid={F.card}
						description={isCard ? undefined : "Only for credit card payments."}
						isDisabled={!isCard}
						isInvalid={invalid(F.card)}
						isRequired={isCard}
						label="Card Type"
						onChange={(k) => {
							clearError(F.card);
							setCard(k);
						}}
						options={PaymentCreditCardTypeValues.map((v) => ({
							id: v,
							label: PaymentCreditCardTypeLabels[v],
						}))}
						value={card}
					/>
				</FieldSpan>
				<FieldSpan span={2}>
					<TextField
						data-testid={F.cheque}
						description={chequeLike ? undefined : "Only for cheque payments."}
						isDisabled={!chequeLike}
						label="Name on Cheque"
						maxLength={50}
						onChange={setNameOnCheque}
						value={nameOnCheque}
					/>
				</FieldSpan>
				<FieldSpan span={2}>
					<DatePicker
						data-testid={F.chequeDate}
						description={chequeLike ? undefined : "Only for cheque payments."}
						isDisabled={!chequeLike}
						label="Cheque Date"
						onChange={setChequeDate}
						value={chequeDate}
					/>
				</FieldSpan>
				<FieldSpan span={2}>
					<TextField
						data-testid={F.from}
						label="Received From"
						maxLength={50}
						onChange={setReceivedFrom}
						value={receivedFrom}
					/>
				</FieldSpan>
				<FieldSpan span={2}>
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
				<FieldSpan span={2}>
					<Select
						data-testid={F.account}
						isDisabled={editing}
						isInvalid={invalid(F.account)}
						isRequired
						label="Account"
						onChange={(k) => {
							clearError(F.account);
							setAccountId(k);
						}}
						options={accountOptions}
						value={accountId}
					/>
				</FieldSpan>
				<FieldSpan span={2}>
					<DatePicker
						data-testid={F.date}
						error={fieldText[F.date]}
						isInvalid={invalid(F.date)}
						isRequired
						label="Date"
						onChange={(v) => {
							clearError(F.date);
							setFieldText((t) => ({ ...t, [F.date]: "" }));
							setDate(v);
						}}
						value={date}
					/>
				</FieldSpan>
				{overpay ? (
					<FieldSpan span={6}>
						<div className="mb-3">
							<Banner
								data-testid="banner-payments-payment-overpay"
								tone="warning"
							>
								{parts("MSG_GLOBAL_E09", [
									formatMoney(roundHalfEven(amount - selectedOwing)),
									formatMoney(selectedOwing),
								])}
							</Banner>
						</div>
						<RadioGroup
							data-testid={F.overpay}
							description={
								chequeLike
									? "A cheque can only be received whole into Trust."
									: undefined
							}
							isInvalid={invalid(F.overpay)}
							isRequired
							label="Overpayment choice"
							onChange={(v) => {
								clearError(F.overpay);
								setChoice(v as OverpayChoice);
							}}
							orientation="vertical"
							value={choice}
						>
							<Radio
								data-testid={`${F.overpay}-owing-and-trust`}
								isDisabled={chequeLike || chosenIds.length === 0}
								value="owing-and-trust"
							>
								Receive the amount owing; put the remainder in Trust
							</Radio>
							<Radio data-testid={`${F.overpay}-all-trust`} value="all-trust">
								Receive the whole amount as a Trust Receipt
							</Radio>
						</RadioGroup>
					</FieldSpan>
				) : null}
			</FormSection>
		</FormDialog>
	);
	// After a successful save the dialog keeps what it showed (the data it reads has just changed) and only locks.
	if (done && frozen.current)
		return cloneElement(frozen.current, { isPending: true });
	frozen.current = node;
	return node;
}
