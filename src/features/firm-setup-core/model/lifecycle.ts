import { allAgents } from "@/entities/agent";
import { allBankAccountReconcileds } from "@/entities/bank-account-reconciled";
import { allCases } from "@/entities/case";
import { allCaseTasks } from "@/entities/case-task";
import { allClients } from "@/entities/client";
import { allClientTrustTransactions } from "@/entities/client-trust-transaction";
import { allCosts } from "@/entities/cost";
import { allCourtHistories } from "@/entities/court-history";
import { allDeposits } from "@/entities/deposit";
import { allDepositTrusts } from "@/entities/deposit-trust";
import { allDisclosures } from "@/entities/disclosure";
import { allOffenseWordings } from "@/entities/offense-wording";
import { allPayments } from "@/entities/payment";
import { allProgramSettings } from "@/entities/program-settings";
import { allSnapShots } from "@/entities/snap-shot";
import { allSubPayments } from "@/entities/sub-payment";
import { allTickets } from "@/entities/ticket";
import { allTicketBillables } from "@/entities/ticket-billable";
import { allUsers } from "@/entities/user";
import { MESSAGE_VARIANTS, msg } from "@/shared/lib/messages";

/** Every entity whose rows may point at a configuration row by id (BR-FIRM-12). */
function referencingRows(recordsOnly: boolean): readonly object[][] {
	const config = recordsOnly ? [] : [allProgramSettings(), allUsers()];
	return [
		...config,
		allClients(),
		allCases(),
		allTickets(),
		allTicketBillables(),
		allCosts(),
		allPayments(),
		allClientTrustTransactions(),
		allDeposits(),
		allDepositTrusts(),
		allBankAccountReconcileds(),
		allSnapShots(),
		allCaseTasks(),
		allCourtHistories(),
		allSubPayments(),
		allDisclosures(),
	];
}

/** BR-FIRM-32: a parent (Offence Section, Agent Company) with a child that is not deleted counts as used. */
export function hasLiveChildren(entityName: string, id: string): boolean {
	if (entityName === "OffenseSection")
		return allOffenseWordings().some(
			(w) => w.fkOffenseID === id && !w.ynDeleted,
		);
	if (entityName === "AgentCompany")
		return allAgents().some((a) => a.fkCompanyID === id && !a.ynDeleted);
	return false;
}

/** BR-FIRM-12: a configuration item is "used" when another record holds its id in a text field.
 *  Ids carry their own prefix, so an equal string is exact enough for the demo. */
export function isUsed(id: string, recordsOnly = false): boolean {
	for (const rows of referencingRows(recordsOnly)) {
		for (const row of rows) {
			const own = (row as { id?: string }).id;
			if (own === id) continue;
			for (const value of Object.values(row)) {
				if (value === id) return true;
			}
		}
	}
	return false;
}

export interface LifecycleBlock {
	/** Why "Deactivate" is not possible (already a `msg`). */
	deactivate?: string;
	/** Why "Delete" is not possible. */
	delete?: string;
	/** Fields that cannot be edited any more (BR-FIRM-09, 10, 31). */
	locked?: boolean;
}

interface LifecycleRow {
	id: string;
	SystemCode?: string;
}

/** BR-FIRM-04, 08, 12: what the lifecycle of one configuration row allows. */
export function lifecycleBlock(
	entityName: string,
	row: LifecycleRow,
): LifecycleBlock {
	const block: LifecycleBlock = {};
	// BR-FIRM-09, 10, 31: the money-bearing fields of a used row are fixed
	if (
		entityName === "TaxRate" ||
		entityName === "BankAccount" ||
		entityName === "PaymentType"
	)
		block.locked = isUsed(row.id, entityName === "BankAccount");
	if (row.SystemCode) {
		block.deactivate = msg("MSG_GLOBAL_E28");
		block.delete = msg("MSG_GLOBAL_E28");
		return block;
	}
	const [settings] = allProgramSettings();
	const isDefault =
		(entityName === "TaxRate" && settings?.fkTaxRateID === row.id) ||
		(entityName === "BankAccount" &&
			[
				settings?.DefaultGen,
				settings?.DefaultGenAccountCreditCard,
				settings?.DefaultTrust,
				settings?.DefaultTrustAccountCreditCard,
			].includes(row.id)) ||
		(entityName === "AgentCompany" &&
			settings?.fkCompanyInstallID === row.id) ||
		(entityName === "Office" &&
			allUsers().some((u) => u.ynIsActive && u.fkOfficeID === row.id));
	if (isDefault) {
		block.deactivate = msg("MSG_FIRM_E05");
		block.delete = msg("MSG_FIRM_E05");
		return block;
	}
	if (isUsed(row.id) || hasLiveChildren(entityName, row.id))
		block.delete = msg("MSG_GLOBAL_E24");
	return block;
}

/** BR-FIRM-06: the same name (any case, trimmed) on another active item of the list; Officer: badge and division. */
export function findDuplicate<T extends { id: string; ynDeleted?: boolean }>(
	rows: readonly T[],
	row: T,
	key: (r: T) => string,
	isActive: (r: T) => boolean = () => true,
): T | undefined {
	const name = key(row).trim().toLowerCase();
	if (!name) return undefined;
	return rows.find(
		(r) =>
			r.id !== row.id &&
			!r.ynDeleted &&
			isActive(r) &&
			key(r).trim().toLowerCase() === name,
	);
}

/** MSG_FIRM_E14 with the field and the range filled in. `rangeIndex` is the index of the range in
 *  `MESSAGE_VARIANTS.MSG_FIRM_E14`: 1 "0 to 100", 2 "0 to 99", 3 "5 to 480", 4 "0 to 30", 5 "0 or more",
 *  6 "1 or more", 7 "12 or more characters". */
export function rangeError(field: string, rangeIndex: number): string {
	const range = MESSAGE_VARIANTS.MSG_FIRM_E14?.[rangeIndex] ?? "";
	return msg("MSG_FIRM_E14")
		.replace("<Field>", field)
		.replace("<range>", range);
}

/** BR-FIRM-01: the only active administrator cannot be deactivated or demoted. */
export function isLastActiveAdmin(userId: string): boolean {
	const admins = allUsers().filter(
		(u) => u.ynIsActive && u.Role === "ROLE-ADMIN",
	);
	return admins.length === 1 && admins[0]?.id === userId;
}
