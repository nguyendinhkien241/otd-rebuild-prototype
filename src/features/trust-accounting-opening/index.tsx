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
import { useOffices } from "@/entities/office";
import { useTickets } from "@/entities/ticket";
import { useUsers } from "@/entities/user";
import { formatDate, localDate } from "@/shared/lib/format";
import { msg } from "@/shared/lib/messages";
import { useSession } from "@/shared/lib/session";
import { entryCode, receiptState } from "@/shared/lib/trust-balance";
import { useDialogParam } from "@/shared/lib/use-dialog-param";
import {
	Banner,
	CAD,
	ComboBox,
	type FieldErrorRef,
	FieldSpan,
	FormDialog,
	FormSection,
	type Key,
	Link,
	NumberField,
	ReadOnlyField,
	Select,
	type SelectOption,
	TextField,
	toast,
} from "@/shared/ui";

const SLUG = "trust-accounting-opening";
const OFFICE_ACCOUNT: Record<string, string> = {
	"off-0001": "bka-0003",
	"off-0002": "bka-0005",
	"off-0003": "bka-0006",
};
const F = {
	account: "select-trust-accounting-opening-trust-account",
	cutoff: "banner-trust-accounting-opening-cutoff",
	ticket: "input-trust-accounting-opening-ticket",
	amount: "input-trust-accounting-opening-amount",
	reason: "input-trust-accounting-opening-reason",
	office: "select-trust-accounting-opening-office",
};

export interface TrustAccountingOpeningDialogProps {
	onDone: (result: { saved: boolean }) => void;
}

/** Opening Balance (SCR-TRU-07, REQ-TRU-27): record the trust money a ticket held at the go-live cut-off date.
 *  `?dialog=trust-accounting-opening`, optionally `&ticket=<id>`. */
export function TrustAccountingOpeningDialog(
	props: TrustAccountingOpeningDialogProps,
) {
	const dialog = useDialogParam(SLUG, { clear: ["ticket"] });
	if (!dialog.isOpen) return null;
	return <OpeningForm {...props} />;
}

function OpeningForm({ onDone }: TrustAccountingOpeningDialogProps) {
	const params = useSearchParams();
	const session = useSession();
	const users = useUsers();
	const tickets = useTickets();
	const clients = useClients();
	const offices = useOffices();
	const entries = useClientTrustTransactions();
	const entryTickets = useClientTrustTransactionTickets();
	const statuses = useClientTrustTransactionStatuses();
	const bankAccounts = useBankAccounts();
	const bankTypes = useBankTypes();

	const userOffice = users.find((u) => u.id === session?.id)?.fkOfficeID;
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
	const ticketOptions = useMemo<SelectOption[]>(
		() =>
			tickets
				.filter((t) => !t.ynDeleted)
				.map((t) => ({
					id: t.id,
					label: `${t.POT} · ${clientName(t.fkClientID)}`,
				})),
		[tickets, clientName],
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

	const [office, setOffice] = useState<Key | null>(userOffice ?? null);
	const [account, setAccount] = useState<Key | null>(null);
	const [ticketKey, setTicketKey] = useState<Key | null>(
		ticketOptions.some((o) => o.id === params?.get("ticket"))
			? (params?.get("ticket") ?? null)
			: null,
	);
	const [amount, setAmount] = useState(Number.NaN);
	const [reason, setReason] = useState("");
	const [errors, setErrors] = useState<FieldErrorRef[]>([]);
	const [errorText, setErrorText] = useState<Record<string, string>>({});

	const accountId = account
		? String(account)
		: (OFFICE_ACCOUNT[String(office ?? "")] ?? "");
	const accountRecord = bankAccounts.find((a) => a.id === accountId);
	const cutoff = accountRecord?.DateTimeStamp?.slice(0, 10);
	const ticket = tickets.find((t) => t.id === String(ticketKey ?? ""));
	const invalid = (field: string) => errors.some((e) => e.field === field);

	const submit = () => {
		const refs: FieldErrorRef[] = [];
		const text: Record<string, string> = {};
		const add = (field: string, label: string, message?: string) => {
			refs.push({ field, label });
			if (message) text[field] = message;
		};
		if (!accountId) add(F.account, "Trust Account");
		else if (!cutoff) add(F.cutoff, "Cut-off Date");
		if (!ticket) add(F.ticket, "Ticket");
		else if (
			entries.some(
				(e) =>
					e.fkBankAccountID === accountId &&
					entryCode(e, statuses) === "trust-opening" &&
					receiptState(e, entries, statuses) === "Effective" &&
					entryTickets.some(
						(l) =>
							l.fkClientTrustTransactionID === e.id &&
							l.fkTicketID === ticket.id,
					),
			)
		)
			add(F.ticket, "Ticket", msg("MSG_TRU_E24"));
		if (Number.isNaN(amount) || amount <= 0)
			add(F.amount, "Amount", msg("MSG_GLOBAL_E23"));
		if (!reason.trim()) add(F.reason, "Reason");
		if (!office) add(F.office, "Office");
		setErrors(refs);
		setErrorText(text);
		if (refs.length || !ticket || !cutoff) return;

		const userId = session?.id ?? "";
		const now = new Date();
		const entry = createClientTrustTransaction({
			fkClientID: ticket.fkClientID,
			fkClientTrustTransactionStatusID:
				statuses.find((s) => s.SystemCode === "trust-opening")?.id ??
				"cts-0008",
			fkBankAccountID: accountId,
			fkOfficeReceivingPaymentID: String(office),
			DateTimeStamp: `${localDate(now)}T${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}:00`,
			TimeStamp: cutoff,
			Credit: amount,
			Debit: 0,
			Reason: reason.trim(),
			ynCleared: true,
			ynClearedByDeposit: false,
			fkUserID: userId,
		});
		createClientTrustTransactionTickets({
			fkClientTrustTransactionID: entry.id,
			fkTicketID: ticket.id,
			Amount: amount,
		});
		logAudit({
			entity: "ClientTrustTransaction",
			recordId: entry.id,
			action: "Created",
			reason: reason.trim(),
			userId,
		});
		toast.success("Opening balance recorded");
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
			title={ticket ? `Opening Balance: ${ticket.POT}` : "Opening Balance"}
		>
			<FormSection title="Opening balance">
				<FieldSpan span={3}>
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
				<FieldSpan span={3}>
					<ReadOnlyField label="Cut-off Date">
						{cutoff ? formatDate(cutoff) : ""}
					</ReadOnlyField>
				</FieldSpan>
				{accountId && !cutoff ? (
					<FieldSpan span={6}>
						<Banner
							action={
								<Link
									data-testid="trust-accounting-opening-link-cutoff"
									href="/bank-reconciliation/cut-off"
								>
									Set the cut-off date
								</Link>
							}
							data-testid={F.cutoff}
							tone="danger"
						>
							{msg("MSG_GLOBAL_E13")} Cut-off Date
						</Banner>
					</FieldSpan>
				) : null}
				<FieldSpan span={6}>
					<ComboBox
						data-testid={F.ticket}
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
			</FormSection>
		</FormDialog>
	);
}
