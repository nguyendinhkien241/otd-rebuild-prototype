"use client";

import { useMemo } from "react";
import {
	type BankAccount,
	updateBankAccount,
	useBankAccounts,
} from "@/entities/bank-account";
import { useBankTypes } from "@/entities/bank-type";
import {
	ActiveBadge,
	AdminOnly,
	auditToggled,
	ConfigList,
	type ConfigRow,
	lifecycleBlock,
} from "@/features/firm-setup-core";
import { useSession } from "@/shared/lib/session";
import { useDialogParam } from "@/shared/lib/use-dialog-param";
import {
	type Column,
	DateCell,
	Link,
	MoneyCell,
	Mono,
	toast,
} from "@/shared/ui";
import { BankAccountDialog } from "./ui/bank-account-dialog";

interface AccountRow extends ConfigRow {
	account: BankAccount;
	typeLabel: string;
}

/** Bank accounts, general and trust (REQ-FIRM-05). */
export default function FirmSetupBankAccountsPage() {
	return (
		<AdminOnly>
			<BankAccountsList />
		</AdminOnly>
	);
}

function BankAccountsList() {
	const userId = useSession()?.id ?? "";
	const accounts = useBankAccounts();
	const types = useBankTypes();
	const dialog = useDialogParam("firm-setup-bank-account", { clear: ["id"] });
	const rows = useMemo<AccountRow[]>(
		() =>
			accounts.map((a) => ({
				id: a.id,
				active: a.ynIsActive,
				deleted: a.ynDeleted,
				account: a,
				typeLabel: types.find((t) => t.id === a.fkBankTypeID)?.BankType ?? "",
			})),
		[accounts, types],
	);

	const columns: Column<AccountRow>[] = [
		{
			id: "name",
			name: "Account Name",
			isRowHeader: true,
			render: (r) => (
				<Link
					className="block truncate"
					data-testid="firm-setup-bank-accounts-link-name"
					onPress={() => dialog.openWith({ id: r.id })}
				>
					{r.account.AccountName}
				</Link>
			),
		},
		{
			id: "bank",
			name: "Bank Name",
			width: 160,
			render: (r) => r.account.BankName,
		},
		{
			id: "number",
			name: "Account Number",
			width: 168,
			render: (r) => <Mono>{r.account.AccountNumber}</Mono>,
		},
		{ id: "type", name: "Type", width: 112, render: (r) => r.typeLabel },
		{
			id: "balance",
			name: "Starting Balance",
			width: 144,
			align: "right",
			render: (r) => <MoneyCell value={r.account.StartingBalance} />,
		},
		{
			id: "cut-off",
			name: "Cut-off Date",
			width: 136,
			render: (r) => <DateCell value={r.account.DateTimeStamp} />,
		},
		{
			id: "status",
			name: "Status",
			width: 112,
			render: (r) => <ActiveBadge active={r.active} />,
		},
	];

	return (
		<ConfigList<AccountRow>
			columns={columns}
			compare={(a, b) =>
				a.account.AccountName.localeCompare(b.account.AccountName)
			}
			historyEntity="BankAccount"
			newLabel="New Bank Account"
			noun="bank accounts"
			onNew={() => dialog.open()}
			onOpen={(r) => dialog.openWith({ id: r.id })}
			rows={rows}
			searchPlaceholder="Name, bank or account number"
			searchText={(r) =>
				`${r.account.AccountName} ${r.account.BankName} ${r.account.AccountNumber}`
			}
			slug="firm-setup-bank-accounts"
			title="Bank Accounts"
			toggle={{
				block: (r) =>
					r.active
						? lifecycleBlock("BankAccount", r.account).deactivate
						: undefined,
				onToggle: (r) => {
					updateBankAccount(r.id, { ynIsActive: !r.active });
					auditToggled("BankAccount", r.id, userId, !r.active);
					toast.success(
						r.active ? "Bank account deactivated" : "Bank account activated",
					);
				},
			}}
		>
			<BankAccountDialog />
		</ConfigList>
	);
}
