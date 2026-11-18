"use client";

import { parseDate } from "@internationalized/date";
import { Lock, Plus } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { useAgentCompanies } from "@/entities/agent-company";
import { historyRows, useAuditEntries } from "@/entities/audit-entry";
import { useCases } from "@/entities/case";
import { useClients } from "@/entities/client";
import type { SubPayment } from "@/entities/sub-payment";
import { type Ticket, useTickets } from "@/entities/ticket";
import { useUsers } from "@/entities/user";
import {
	canAdd,
	isDuplicateCheque,
	isValidFee,
	leftToRecord,
	type PayLine,
	type PaymentStatus,
	PaymentStatusBadge,
	paidTo,
	paymentStatus,
	removeAgent,
	savePayments,
	stillOwed,
	useTicketPayments,
	useWarningQueue,
	voidPayment,
	W03Message,
	type Warning,
} from "@/features/subcontracting-flow";
import { formatMoney, localDate } from "@/shared/lib/format";
import { msg } from "@/shared/lib/messages";
import { useSession } from "@/shared/lib/session";
import { useDialogParam } from "@/shared/lib/use-dialog-param";
import {
	Banner,
	Button,
	CAD,
	type Column,
	ConfirmDialog,
	DataTable,
	DateCell,
	DatePicker,
	type DateValue,
	EmptyState,
	ErrorSummary,
	type FieldErrorRef,
	FieldSpan,
	FormDialog,
	FormSection,
	HistoryDialog,
	MoneyCell,
	Mono,
	NumberField,
	ReadOnlyField,
	ReasonDialog,
	TextField,
	toast,
} from "@/shared/ui";

const SLUG = "subcontracting-payments";
/** The row of the list opens a ticket; without `&ticket` the dialog opens this one [ĐỀ XUẤT]. */
const DEFAULT_TICKET = "tkt-0043";

const F = {
	agent: "input-subcontracting-payments-agent-company",
	fee: "input-subcontracting-payments-fee",
	owed: "input-subcontracting-payments-still-owed",
	left: "input-subcontracting-payments-left-to-record",
};
const fieldOf = (kind: "amount" | "date-paid" | "cheque", id: string) =>
	`input-subcontracting-payments-${kind}-${id}`;

interface Draft {
	amount: number;
	date: DateValue | null;
	cheque: string;
}

interface Line {
	id: string;
	isNew: boolean;
	rec?: SubPayment;
	agentId: string;
	base: PaymentStatus;
}

/** SCR-SUB-02: record, edit and void the sub payments of one ticket and see Still Owed and Left To Record.
 *  Opens with `?dialog=subcontracting-payments&ticket=<id>[&returnTo=<path>]`. */
export function PaymentsDialog() {
	const params = useSearchParams();
	const router = useRouter();
	const dialog = useDialogParam(SLUG, { clear: ["ticket", "returnTo"] });
	const tickets = useTickets();
	if (!dialog.isOpen) return null;
	const ticketId = params?.get("ticket") ?? DEFAULT_TICKET;
	const rt = params?.get("returnTo");
	const returnTo = rt?.startsWith("/") && !rt.startsWith("//") ? rt : undefined;
	const close = () => {
		if (returnTo) router.push(returnTo);
		else dialog.close();
	};
	const ticket = tickets.find((t) => t.id === ticketId);
	if (!ticket)
		return (
			<FormDialog
				isOpen
				onOpenChange={(open) => {
					if (!open) close();
				}}
				onSubmit={close}
				requiredNote={false}
				size="lg"
				slug={SLUG}
				title="Sub Contracting Payments"
			>
				<EmptyState
					data-testid="subcontracting-payments-missing"
					title="This ticket does not exist."
				/>
			</FormDialog>
		);
	return (
		<PaymentsBody
			key={ticket.id}
			onClose={close}
			returnTo={returnTo}
			ticket={ticket}
		/>
	);
}

function PaymentsBody({
	ticket,
	returnTo,
	onClose,
}: {
	ticket: Ticket;
	returnTo?: string;
	onClose: () => void;
}) {
	const router = useRouter();
	const session = useSession();
	const userId = session?.id ?? "";
	const isAdmin = session?.role === "ROLE-ADMIN";
	const users = useUsers();
	const audit = useAuditEntries();
	const payments = useTicketPayments(ticket.id);
	const companies = useAgentCompanies();
	const kase = useCases().find((c) => c.id === ticket.fkTicketFileNumberID);
	const client = useClients().find((c) => c.id === ticket.fkClientID);
	const agent = companies.find((c) => c.id === ticket.fkAgentID);

	const [fee, setFee] = useState<number>(
		ticket.ReferralAmountToPay ?? Number.NaN,
	);
	const [drafts, setDrafts] = useState<Record<string, Draft>>({});
	const [newIds, setNewIds] = useState<string[]>([]);
	const [seq, setSeq] = useState(1);
	const [errors, setErrors] = useState<FieldErrorRef[]>([]);
	const [fieldErr, setFieldErr] = useState<Record<string, string>>({});
	const [voiding, setVoiding] = useState<SubPayment | null>(null);
	const [history, setHistory] = useState<SubPayment | null>(null);
	const [removing, setRemoving] = useState(false);

	const feeValue = Number.isFinite(fee) ? fee : undefined;
	const clientName = client
		? `${client.Lastname}${client.FirstName ? `, ${client.FirstName}` : ""}`
		: "";
	const caseId = ticket.fkTicketFileNumberID;
	const companyName = (id: string) =>
		companies.find((c) => c.id === id)?.CompanyName ?? "";

	const lines: Line[] = [
		...payments.map(
			(p): Line => ({
				id: p.id,
				isNew: false,
				rec: p,
				agentId: p.fkAgentID,
				base: paymentStatus(p),
			}),
		),
		...newIds.map(
			(id): Line => ({
				id,
				isNew: true,
				agentId: ticket.fkAgentID ?? "",
				base: "Unpaid",
			}),
		),
	];
	const editable = (l: Line) => l.isNew || l.base === "Unpaid";
	const draftOf = (l: Line): Draft =>
		drafts[l.id] ?? {
			amount: l.rec?.Amount ?? Number.NaN,
			date: l.rec?.DatePaid ? parseDate(l.rec.DatePaid) : null,
			cheque: l.rec?.ChequeNumber ?? "",
		};
	const liveStatus = (l: Line): PaymentStatus =>
		editable(l) ? (draftOf(l).date ? "Paid" : "Unpaid") : l.base;
	const patchDraft = (l: Line, patch: Partial<Draft>) =>
		setDrafts((d) => ({ ...d, [l.id]: { ...draftOf(l), ...patch } }));
	const clearError = (field: string) => {
		setErrors((e) =>
			e.some((x) => x.field === field) ? e.filter((x) => x.field !== field) : e,
		);
		setFieldErr((e) => {
			if (!(field in e)) return e;
			const { [field]: _gone, ...rest } = e;
			return rest;
		});
	};

	const payLines: PayLine[] = lines.map((l) => ({
		fkAgentID: l.agentId,
		Amount: editable(l) ? draftOf(l).amount : (l.rec?.Amount ?? 0),
		status: liveStatus(l),
	}));
	const owed = stillOwed(feeValue, ticket.fkAgentID, payLines);
	const left = leftToRecord(feeValue, ticket.fkAgentID, payLines);
	const dirty =
		newIds.length > 0 ||
		feeValue !== ticket.ReferralAmountToPay ||
		lines.some((l) => !l.isNew && editable(l) && l.id in drafts);
	const addAllowed = canAdd({
		fkAgentID: ticket.fkAgentID,
		ReferralAmountToPay: feeValue,
	});

	const add = () => {
		const id = `new-${seq}`;
		setSeq((n) => n + 1);
		setNewIds((ids) => [...ids, id]);
		setDrafts((d) => ({
			...d,
			[id]: {
				amount: Number.NaN,
				date: parseDate(localDate()),
				cheque: "",
			},
		}));
		requestAnimationFrame(() =>
			document
				.querySelector<HTMLElement>(`[data-testid="${fieldOf("amount", id)}"]`)
				?.focus(),
		);
	};

	const commit = () => {
		const changedFee = feeValue !== ticket.ReferralAmountToPay;
		savePayments({
			ticketId: ticket.id,
			agentId: ticket.fkAgentID ?? "",
			fee: changedFee ? { value: feeValue } : undefined,
			lines: lines.filter(editable).map((l) => {
				const d = draftOf(l);
				return {
					id: l.id,
					isNew: l.isNew,
					Amount: d.amount,
					DatePaid: d.date ? d.date.toString() : undefined,
					ChequeNumber: d.cheque,
				};
			}),
			userId,
		});
		toast.success("Sub contracting saved");
		setDrafts({});
		setNewIds([]);
		setErrors([]);
		setFieldErr({});
		if (returnTo) router.push(returnTo);
	};
	const queue = useWarningQueue(commit);

	const submit = () => {
		const errs: FieldErrorRef[] = [];
		const fe: Record<string, string> = {};
		if (feeValue !== undefined && !isValidFee(feeValue)) {
			fe[F.fee] = msg("MSG_CASE_E11");
			errs.push({
				field: F.fee,
				label: `Sub-contract Amount: ${msg("MSG_CASE_E11")}`,
			});
		}
		const today = localDate();
		lines.forEach((l, i) => {
			if (!editable(l)) return;
			const d = draftOf(l);
			const row = l.isNew ? `New payment (row ${i + 1})` : `Row ${i + 1}`;
			if (!(Number.isFinite(d.amount) && d.amount > 0)) {
				const f = fieldOf("amount", l.id);
				fe[f] = msg("MSG_GLOBAL_E23");
				errs.push({
					field: f,
					label: `${row}, Amount: ${msg("MSG_GLOBAL_E23")}`,
				});
			}
			if (d.date && d.date.toString() > today) {
				const f = fieldOf("date-paid", l.id);
				fe[f] = msg("MSG_SUB_E04");
				errs.push({
					field: f,
					label: `${row}, Date Paid: ${msg("MSG_SUB_E04")}`,
				});
			}
		});
		setFieldErr(fe);
		setErrors(errs);
		if (errs.length > 0) return;

		const warnings: Warning[] = [];
		const savedLines: PayLine[] = payments.map((p) => ({
			fkAgentID: p.fkAgentID,
			Amount: p.Amount,
			status: paymentStatus(p),
		}));
		if (
			feeValue !== ticket.ReferralAmountToPay &&
			feeValue !== undefined &&
			feeValue < paidTo(savedLines, ticket.fkAgentID)
		)
			warnings.push({
				scope: "subcontracting-w02",
				title: "Fee Below Amount Paid",
				message: msg("MSG_SUB_W02"),
				confirmLabel: "Save anyway",
			});
		const raised = lines.some((l) => {
			if (l.isNew) return true;
			return editable(l) && draftOf(l).amount > (l.rec?.Amount ?? 0);
		});
		if (raised && left < 0)
			warnings.push({
				scope: "subcontracting-w01",
				title: "Total Above Fee to Pay",
				message: msg("MSG_SUB_W01"),
				confirmLabel: "Save anyway",
			});
		const merged = [
			...payments.map((p) => {
				const l = lines.find((x) => x.id === p.id);
				return l && editable(l) ? { ...p, ChequeNumber: draftOf(l).cheque } : p;
			}),
			...lines
				.filter((l) => l.isNew)
				.map((l) => ({
					id: l.id,
					ChequeNumber: draftOf(l).cheque,
					ynVoid: false,
					ynDeleted: false,
				})),
		];
		const duplicate = lines.some((l) => {
			if (!editable(l)) return false;
			const cheque = draftOf(l).cheque;
			if (!l.isNew && cheque.trim() === (l.rec?.ChequeNumber ?? "").trim())
				return false;
			return isDuplicateCheque(cheque, l.id, merged);
		});
		if (duplicate)
			warnings.push({
				scope: "subcontracting-w04",
				title: "Cheque Number Already Used",
				message: msg("MSG_SUB_W04"),
				confirmLabel: "Save anyway",
			});
		queue.start(warnings);
	};

	const currentPayments = payments.filter(
		(p) =>
			p.fkAgentID === ticket.fkAgentID &&
			(paymentStatus(p) === "Unpaid" || paymentStatus(p) === "Paid"),
	);
	const w03Items = currentPayments.map(
		(p) =>
			`${formatMoney(p.Amount)} · ${p.ChequeNumber || "No cheque"} · ${paymentStatus(p)}`,
	);
	const doRemove = () => {
		removeAgent(ticket.id);
		toast.success("Agent company removed");
	};

	const columns: Column<Line>[] = [
		{
			id: "agent-company",
			name: "Agent Company",
			isRowHeader: true,
			render: (l) => companyName(l.agentId),
		},
		{
			id: "amount",
			name: "Amount",
			width: 108,
			align: "right",
			render: (l) =>
				editable(l) ? (
					<NumberField
						className="[&>div:first-child]:sr-only"
						data-testid={fieldOf("amount", l.id)}
						isInvalid={fieldOf("amount", l.id) in fieldErr}
						formatOptions={CAD}
						label="Amount"
						minValue={0}
						onChange={(v) => {
							clearError(fieldOf("amount", l.id));
							patchDraft(l, { amount: v });
						}}
						value={draftOf(l).amount}
					/>
				) : (
					<MoneyCell value={l.rec?.Amount} />
				),
		},
		{
			id: "date-paid",
			name: "Date Paid",
			width: 140,
			render: (l) =>
				editable(l) ? (
					<DatePicker
						className="[&>div:first-child]:sr-only"
						data-testid={fieldOf("date-paid", l.id)}
						isInvalid={fieldOf("date-paid", l.id) in fieldErr}
						incomplete="clear"
						label="Date Paid"
						onChange={(v) => {
							clearError(fieldOf("date-paid", l.id));
							patchDraft(l, { date: v });
						}}
						value={draftOf(l).date}
					/>
				) : (
					<DateCell value={l.rec?.DatePaid} />
				),
		},
		{
			id: "cheque-number",
			name: "Cheque Number",
			width: 128,
			render: (l) =>
				editable(l) ? (
					<TextField
						className="[&>div:first-child]:sr-only"
						data-testid={fieldOf("cheque", l.id)}
						label="Cheque Number"
						onChange={(v) => patchDraft(l, { cheque: v })}
						value={draftOf(l).cheque}
					/>
				) : (
					(l.rec?.ChequeNumber ?? "")
				),
		},
		{
			id: "status",
			name: "Status",
			width: 100,
			render: (l) => (
				<div className="-mr-2 flex items-center gap-0.5">
					<PaymentStatusBadge status={liveStatus(l)} />
					{l.base === "Paid" ? (
						<Button
							aria-label="Locked"
							data-testid={`subcontracting-payments-btn-locked-${l.id}`}
							disabledReason={msg("MSG_SUB_E02")}
							isDisabled
							size="icon-sm"
							variant="ghost"
						>
							<Lock aria-hidden="true" className="size-4" strokeWidth={1.75} />
						</Button>
					) : null}
				</div>
			),
		},
	];

	const hasVoid = (l: Line) =>
		l.base === "Voided" || l.base === "Deleted with ticket";

	return (
		<>
			<FormDialog
				extraActions={
					<Button
						data-testid="subcontracting-payments-btn-ticket-history"
						onPress={() =>
							router.push(`/cases/${caseId}/ticket-history?ticket=${ticket.id}`)
						}
						variant="secondary"
					>
						Ticket History
					</Button>
				}
				isOpen
				onOpenChange={(open) => {
					if (!open) onClose();
				}}
				onSubmit={submit}
				requiredNote={false}
				size="lg"
				slug={SLUG}
				title={`Sub Contracting Payments: ${clientName}`}
			>
				<p
					className="text-body text-fg-2 mb-5"
					data-testid="subcontracting-payments-identity"
				>
					<Mono>{ticket.POT}</Mono> · {clientName} · Case{" "}
					<Mono>{kase?.FileNumber ?? ""}</Mono>
				</p>
				{errors.length > 0 ? (
					<div className="mb-5">
						<ErrorSummary
							errors={errors}
							scope={SLUG}
							title="The payments could not be saved:"
						/>
					</div>
				) : null}
				{addAllowed ? null : (
					<div className="mb-5">
						<Banner
							action={
								<Button
									data-testid="subcontracting-payments-btn-open-sub-contracting"
									onPress={() => router.push(`/subcontracting/${caseId}`)}
									size="sm"
									variant="secondary"
								>
									Open Sub Contracting
								</Button>
							}
							data-testid="banner-subcontracting-payments-e03"
							tone="warning"
						>
							{msg("MSG_SUB_E03")}
						</Banner>
					</div>
				)}
				<FormSection title="Ticket">
					<FieldSpan span={3}>
						<ReadOnlyField label="Agent Company">
							<div className="flex w-full min-w-0 items-center justify-between gap-3">
								<span className="truncate" data-testid={F.agent}>
									{agent?.CompanyName ?? "Not assigned"}
								</span>
								<Button
									data-testid="subcontracting-payments-btn-remove"
									disabledReason="No agent company is assigned."
									isDisabled={!ticket.fkAgentID}
									onPress={() =>
										w03Items.length > 0 ? setRemoving(true) : doRemove()
									}
									size="sm"
									variant="secondary"
								>
									Remove
								</Button>
							</div>
						</ReadOnlyField>
					</FieldSpan>
					<FieldSpan span={3}>
						<NumberField
							data-testid={F.fee}
							error={fieldErr[F.fee]}
							formatOptions={CAD}
							label="Sub-contract Amount"
							minValue={0}
							onChange={(v) => {
								clearError(F.fee);
								setFee(v);
							}}
							value={fee}
						/>
					</FieldSpan>
					<FieldSpan span={3}>
						<ReadOnlyField label="Still Owed">
							<span data-testid={F.owed}>
								<MoneyCell owing value={owed} />
							</span>
							{dirty ? (
								<span className="text-caption text-fg-muted ml-2">
									includes unsaved rows
								</span>
							) : null}
						</ReadOnlyField>
					</FieldSpan>
					<FieldSpan span={3}>
						<ReadOnlyField label="Left To Record">
							<span data-testid={F.left}>
								{left < 0 ? (
									<span className="text-danger font-medium tabular-nums">
										{formatMoney(left)}
									</span>
								) : (
									<MoneyCell value={left} />
								)}
							</span>
							{dirty ? (
								<span className="text-caption text-fg-muted ml-2">
									includes unsaved rows
								</span>
							) : null}
						</ReadOnlyField>
					</FieldSpan>
				</FormSection>
				<section className="border-line mt-6 border-t pt-5">
					<div className="mb-3 flex items-center justify-between">
						<div>
							<h3 className="text-body text-fg font-semibold">Payments</h3>
							<p className="text-caption text-fg-muted">
								Leave Date Paid blank while the payment is unpaid.
							</p>
						</div>
						<Button
							data-testid="subcontracting-payments-btn-add"
							disabledReason={msg("MSG_SUB_E03")}
							isDisabled={!addAllowed}
							onPress={add}
							size="sm"
							variant="secondary"
						>
							<Plus
								aria-hidden="true"
								className="-ml-1 size-4"
								strokeWidth={2}
							/>
							Add
						</Button>
					</div>
					<DataTable
						aria-label="Payments"
						columns={columns}
						data-testid="tbl-subcontracting-payment-lines"
						dependencies={[drafts, fieldErr, isAdmin]}
						empty={
							<EmptyState
								data-testid="subcontracting-payment-lines-empty"
								title="No payments recorded for this ticket."
							/>
						}
						getRowId={(l) => l.id}
						rowActions={[
							{
								id: "void",
								label: "Void",
								isHidden: () => !isAdmin,
								isDisabled: (l) => l.isNew || hasVoid(l),
								disabledReason: (l) =>
									l.isNew
										? "Save the payment first."
										: "This payment can no longer be voided.",
								onAction: (l) => l.rec && setVoiding(l.rec),
							},
							{
								id: "history",
								label: "History",
								isHidden: () => !isAdmin,
								isDisabled: (l) => l.isNew,
								disabledReason: () => "Save the payment first.",
								onAction: (l) => l.rec && setHistory(l.rec),
							},
							{
								id: "discard",
								label: "Discard Row",
								isHidden: (l) => !l.isNew,
								onAction: (l) => {
									setNewIds((ids) => ids.filter((x) => x !== l.id));
									clearError(fieldOf("amount", l.id));
									clearError(fieldOf("date-paid", l.id));
								},
							},
						]}
						rowDataAttrs={(l) => ({
							"data-row": "sub-payment-line",
							"data-sub-payment-id": l.id,
						})}
						rows={lines}
					/>
				</section>
			</FormDialog>
			{queue.dialog}
			<ConfirmDialog
				confirmLabel="Continue"
				data-testid="dlg-subcontracting-w03"
				isOpen={removing}
				message={<W03Message items={w03Items} />}
				onConfirm={doRemove}
				onOpenChange={setRemoving}
				title="Remove Agent Company"
			/>
			<ReasonDialog
				confirmLabel="Void"
				isOpen={voiding !== null}
				message={
					voiding
						? `${clientName} · ${ticket.POT} · ${formatMoney(voiding.Amount)} · ${companyName(voiding.fkAgentID)}`
						: undefined
				}
				onConfirm={(reason) => {
					if (!voiding) return false;
					voidPayment({ id: voiding.id, reason, userId });
					toast.success("Payment voided");
					return undefined;
				}}
				onOpenChange={(open) => {
					if (!open) setVoiding(null);
				}}
				slug="subcontracting-void"
				title={`Void Payment: ${ticket.POT}`}
				tone="danger"
			/>
			<HistoryDialog
				isOpen={history !== null}
				onOpenChange={(open) => {
					if (!open) setHistory(null);
				}}
				rows={
					history
						? historyRows(audit, {
								entity: "SubPayment",
								recordIds: [history.id],
								userName: (id) =>
									users.find((u) => u.id === id)?.FullName ?? "",
							})
						: []
				}
				slug="subcontracting-history"
				title={`Payment History: ${ticket.POT}`}
			/>
		</>
	);
}
