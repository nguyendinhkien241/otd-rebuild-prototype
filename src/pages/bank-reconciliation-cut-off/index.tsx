"use client";

import { parseDate } from "@internationalized/date";
import { Plus } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { logAudit } from "@/entities/audit-entry";
import { type BankAccount, updateBankAccount } from "@/entities/bank-account";
import { useBankAccountReconcileds } from "@/entities/bank-account-reconciled";
import {
	type BankTransaction,
	updateBankTransaction,
	useBankTransactions,
} from "@/entities/bank-transaction";
import { useBankTransactionTypes } from "@/entities/bank-transaction-type";
import { useClientTrustTransactions } from "@/entities/client-trust-transaction";
import { useClientTrustTransactionStatuses } from "@/entities/client-trust-transaction-status";
import { useClientTrustTransfers } from "@/entities/client-trust-transfer";
import { useDepositTrusts } from "@/entities/deposit-trust";
import { formatDate, formatMoney, localDate } from "@/shared/lib/format";
import { msg } from "@/shared/lib/messages";
import { useSession } from "@/shared/lib/session";
import { entryCode } from "@/shared/lib/trust-balance";
import {
	Banner,
	Button,
	type Column,
	DataTable,
	DatePicker,
	type DateValue,
	EmptyState,
	type FieldErrorRef,
	FieldSpan,
	FormPage,
	FormSection,
	MoneyCell,
	NoAccess,
	PageBody,
	PageHeader,
	ReasonDialog,
	toast,
} from "@/shared/ui";
import {
	AccountSelect,
	useReconParams,
} from "@/widgets/bank-reconciliation-core";
import { OpeningItemDialog } from "./opening-item-dialog";

const SLUG = "bank-reconciliation-cut-off";
const LOCKED = "Locked after the first reconciliation.";
const F = {
	account: `select-${SLUG}-account`,
	date: `input-${SLUG}-cut-off-date`,
};
const OPENING_TYPES = ["btt-0002", "btt-0003"];

/** Cut-off Date and Opening Items (SCR-BNK-04, REQ-BNK-08): the go-live date of a trust account and the outstanding
 *  items of the old system. ROLE-ADMIN only. */
export default function BankReconciliationCutOffPage() {
	const role = useSession()?.role;
	const params = useSearchParams();
	const closedAll = useBankAccountReconcileds();
	const { accounts, account: fallback, setAccount } = useReconParams();
	// Default: the account in the URL, else the first one still open to changes (not locked by a reconciled month).
	const account =
		accounts.find((a) => a.id === params?.get("account")) ??
		accounts.find((a) => !closedAll.some((c) => c.fkBankAccountID === a.id)) ??
		fallback;
	const accountId = account?.id ?? "";

	if (role !== "ROLE-ADMIN")
		return (
			<PageBody data-testid={`page-${SLUG}`}>
				<PageHeader className="pt-0" title="Cut-off Date and Opening Items" />
				<NoAccess backHref="/" backLabel="Back to Today" />
			</PageBody>
		);
	if (!account)
		return (
			<PageBody data-testid={`page-${SLUG}`}>
				<PageHeader className="pt-0" title="Cut-off Date and Opening Items" />
				<EmptyState title="No trust account is available." />
			</PageBody>
		);
	// One form per account: switching account starts again from that account's saved date.
	return (
		<CutOffForm
			account={account}
			accountId={accountId}
			accounts={accounts}
			key={accountId}
			onAccount={setAccount}
		/>
	);
}

function CutOffForm({
	account,
	accountId,
	accounts,
	onAccount,
}: {
	account: BankAccount;
	accountId: string;
	accounts: BankAccount[];
	onAccount: (id: string) => void;
}) {
	const router = useRouter();
	const session = useSession();
	const closed = useBankAccountReconcileds();
	const bankTxs = useBankTransactions();
	const txTypes = useBankTransactionTypes();
	const entries = useClientTrustTransactions();
	const statuses = useClientTrustTransactionStatuses();
	const transfers = useClientTrustTransfers();
	const deposits = useDepositTrusts();
	const [date, setDate] = useState<DateValue | null>(
		account.DateTimeStamp
			? parseDate(account.DateTimeStamp.slice(0, 10))
			: null,
	);
	const [errors, setErrors] = useState<FieldErrorRef[]>([]);
	const [errorText, setErrorText] = useState<Record<string, string>>({});
	const [saving, setSaving] = useState(false);
	const [adding, setAdding] = useState(false);
	const [deleting, setDeleting] = useState<BankTransaction | undefined>();

	const locked = closed.some((c) => c.fkBankAccountID === accountId);
	const typedDate = date?.toString() ?? "";
	const items = bankTxs
		.filter(
			(t) =>
				t.fkBankAccountID === accountId &&
				!t.ynDeleted &&
				OPENING_TYPES.includes(t.fkBankTransactionTypeID),
		)
		.sort((a, b) => a.Date.localeCompare(b.Date));
	const goMonth = () =>
		router.push(`/bank-reconciliation?account=${accountId}`);

	const typeLabel = (t: BankTransaction) =>
		txTypes.find((x) => x.id === t.fkBankTransactionTypeID)
			?.BankTransactionType ?? "";

	/** Earliest trust transaction of the account (opening entries aside): its date and kind (VAL-BNK-10). */
	const earliest = () => {
		const found: { date: string; kind: string }[] = [
			...entries
				.filter(
					(e) =>
						e.fkBankAccountID === accountId &&
						entryCode(e, statuses) !== "trust-opening",
				)
				.map((e) => ({
					date: e.TimeStamp.slice(0, 10),
					kind:
						entryCode(e, statuses) === "trust-adjustment"
							? "Adjustment"
							: entryCode(e, statuses) === "trust-receipt"
								? "Trust receipt"
								: "Trust entry",
				})),
			...transfers
				.filter((t) => t.fkTrustBankAccountID === accountId)
				.map((t) => ({
					date: t.Date.slice(0, 10),
					kind: "Trust disbursement",
				})),
			...deposits
				.filter((d) => d.fkBankAccountID === accountId)
				.map((d) => ({ date: d.Date.slice(0, 10), kind: "Trust deposit" })),
		];
		return found.sort((a, b) => a.date.localeCompare(b.date))[0];
	};

	const submit = () => {
		if (saving) return;
		if (locked) return;
		const refs: FieldErrorRef[] = [];
		const text: Record<string, string> = {};
		const fail = (message: string) => {
			refs.push({ field: F.date, label: "Date Last Reconciled" });
			text[F.date] = message;
		};
		// VAL-BNK-09, 10, 11 in order: E03, E13, E12, E08 (stop at the first).
		const opening = entries.find(
			(e) =>
				e.fkBankAccountID === accountId &&
				entryCode(e, statuses) === "trust-opening" &&
				!entries.some((x) => x.fkReversedEntryID === e.id),
		);
		const first = earliest();
		if (!typedDate) fail(msg("MSG_BNK_E03"));
		else if (typedDate > localDate()) fail(msg("MSG_BNK_E13"));
		else if (opening && typedDate > opening.TimeStamp.slice(0, 10))
			fail(
				msg("MSG_BNK_E12", {
					loai_giao_dich: "Opening balance",
					ngay:
						account.DateTimeStamp?.slice(0, 10) ??
						opening.TimeStamp.slice(0, 10),
				}),
			);
		else if (first && typedDate > first.date)
			fail(
				msg("MSG_BNK_E12", { loai_giao_dich: first.kind, ngay: first.date }),
			);
		else if (items.some((t) => t.Date.slice(0, 10) >= typedDate))
			fail(msg("MSG_BNK_E08", { ngay_cat: typedDate }));
		setErrors(refs);
		setErrorText(text);
		if (refs.length) return;

		setSaving(true);
		updateBankAccount(accountId, { DateTimeStamp: typedDate });
		logAudit({
			entity: "BankAccount",
			recordId: accountId,
			action: "Updated",
			field: "DateTimeStamp",
			oldValue: account.DateTimeStamp?.slice(0, 10),
			newValue: typedDate,
			userId: session?.id ?? "",
		});
		toast.success("Cut-off date saved");
		goMonth();
	};

	const columns: Column<BankTransaction>[] = [
		{
			id: "type",
			name: "Type",
			wrap: true,
			isRowHeader: true,
			render: (t) => typeLabel(t),
		},
		{
			id: "date",
			name: "Date",
			width: 136,
			render: (t) => formatDate(t.Date),
		},
		{
			id: "cheque",
			name: "Cheque #",
			width: 120,
			render: (t) => t.ChequeNumber ?? "",
		},
		{
			id: "amount",
			name: "Amount",
			width: 128,
			align: "right",
			render: (t) => (
				<MoneyCell value={t.DebitAmount > 0 ? t.DebitAmount : t.CreditAmount} />
			),
		},
		{ id: "notes", name: "Notes", wrap: true, render: (t) => t.Notes ?? "" },
	];

	const crumbs = [
		{
			label: "Monthly Account Reconciliation",
			href: `/bank-reconciliation?account=${accountId}`,
		},
		{ label: "Cut-off Date" },
	];
	const sections = (
		<>
			<FormSection title="Account">
				<FieldSpan span={3}>
					<AccountSelect
						accounts={accounts}
						data-testid={F.account}
						onChange={onAccount}
						value={accountId}
					/>
				</FieldSpan>
				<FieldSpan span={3}>
					<DatePicker
						data-testid={F.date}
						description={locked ? LOCKED : "Choose the first day of a month."}
						error={errorText[F.date]}
						isDisabled={locked}
						isInvalid={errors.some((e) => e.field === F.date)}
						isRequired
						label="Date Last Reconciled"
						onChange={setDate}
						value={date}
					/>
				</FieldSpan>
			</FormSection>
			<FormSection title="Opening outstanding items">
				<FieldSpan span={6}>
					<div className="mb-3 flex items-center justify-between gap-4">
						<p className="text-body text-fg-muted">
							Cheques and deposits of the old system that had not cleared before
							the cut-off date.
						</p>
						<Button
							data-testid={`${SLUG}-btn-add-item`}
							disabledReason={locked ? LOCKED : "Set the cut-off date first."}
							isDisabled={locked || !typedDate}
							onPress={() => setAdding(true)}
						>
							<Plus
								aria-hidden="true"
								className="-ml-1 size-4"
								strokeWidth={2}
							/>
							Add Opening Item
						</Button>
					</div>
					<DataTable
						aria-label="Opening outstanding items"
						columns={columns}
						data-testid={`tbl-${SLUG}-items`}
						empty={
							<EmptyState
								data-testid={`${SLUG}-items-empty`}
								title="No opening items."
							/>
						}
						getRowId={(t) => t.id}
						rowActions={[
							{
								id: "delete",
								label: "Delete",
								danger: true,
								isDisabled: () => locked,
								disabledReason: () => LOCKED,
								onAction: (t) => setDeleting(t),
								"data-testid": `${SLUG}-btn-delete`,
							},
						]}
						rowDataAttrs={(t) => ({
							"data-row": "opening-item",
							"data-transaction-id": t.id,
						})}
						rows={items}
					/>
				</FieldSpan>
			</FormSection>
		</>
	);

	return (
		<>
			{locked ? (
				// Locked after the first reconciliation: a read-only page, no Save.
				<PageBody data-testid={`page-${SLUG}`}>
					<PageHeader
						breadcrumbs={crumbs}
						className="pt-0"
						secondary={[
							<Button
								data-testid={`${SLUG}-btn-back`}
								key="back"
								onPress={goMonth}
							>
								Back to Reconciliation
							</Button>,
						]}
						title="Cut-off Date and Opening Items"
					/>
					<div className="mb-6">
						<Banner data-testid={`banner-${SLUG}-locked`} tone="info">
							The cut-off date is locked because this account already has a
							reconciled month.
						</Banner>
					</div>
					{sections}
				</PageBody>
			) : (
				<FormPage
					breadcrumbs={crumbs}
					errors={errors}
					isPending={saving}
					onCancel={goMonth}
					onSubmit={submit}
					slug={SLUG}
					title="Cut-off Date and Opening Items"
				>
					{sections}
				</FormPage>
			)}
			<OpeningItemDialog
				accountId={accountId}
				accountName={account.AccountName}
				cutOff={typedDate}
				isOpen={adding}
				onClose={() => setAdding(false)}
			/>
			<ReasonDialog
				confirmLabel="Delete Item"
				isOpen={deleting !== undefined}
				message={
					deleting
						? `${account.AccountName} · ${typeLabel(deleting)} · ${formatDate(deleting.Date)} · ${formatMoney(deleting.DebitAmount > 0 ? deleting.DebitAmount : deleting.CreditAmount)}`
						: undefined
				}
				onConfirm={(reason) => {
					if (!deleting) return;
					if (locked) return;
					updateBankTransaction(deleting.id, { ynDeleted: true });
					logAudit({
						entity: "BankTransaction",
						recordId: deleting.id,
						action: "Soft-deleted",
						reason,
						userId: session?.id ?? "",
					});
					toast.success("Opening item deleted");
				}}
				onOpenChange={(o) => {
					if (!o) setDeleting(undefined);
				}}
				slug="bank-reconciliation-delete-opening-item"
				title={`Delete Opening Item: ${deleting ? formatDate(deleting.Date) : ""}`}
				tone="danger"
			/>
		</>
	);
}
