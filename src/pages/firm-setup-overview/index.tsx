"use client";

import { CreditCard, Landmark, TriangleAlert, Users } from "lucide-react";
import { useMemo } from "react";
import { useBankAccounts } from "@/entities/bank-account";
import { useBankTypes } from "@/entities/bank-type";
import {
	nextSequenceNumber,
	useNumberSequences,
} from "@/entities/number-sequence";
import { useOffices } from "@/entities/office";
import { usePaymentTypes } from "@/entities/payment-type";
import { useProgramSettings } from "@/entities/program-settings";
import { useSurchargeCalcs } from "@/entities/surcharge-calc";
import { useTaxRates } from "@/entities/tax-rate";
import { useUsers } from "@/entities/user";
import {
	AdminOnly,
	CATALOGS,
	SETUP_SECTIONS,
	useLockedEmails,
} from "@/features/firm-setup-core";
import {
	Checklist,
	ChecklistRow,
	PageBody,
	PageHeader,
	StatStrip,
	StatTile,
} from "@/shared/ui";

interface Check {
	/** One line of figures. */
	summary: string;
	/** Set when a figure needs a look; the text says why. */
	attention?: string;
}

const ICON = { strokeWidth: 1.75 } as const;
const plural = (n: number, one: string, many = `${one}s`) =>
	`${n} ${n === 1 ? one : many}`;

/** Firm Setup overview (v5, layout of direction B, ROLE-ADMIN only): the main figures on top, then one checklist
 *  row per section with its state (ok or needs attention), a summary of its figures and a link into it. Every
 *  figure is read from the section's own entity hook; nothing is computed that the sections do not show. */
export default function FirmSetupOverviewPage() {
	return (
		<AdminOnly>
			<Overview />
		</AdminOnly>
	);
}

function Overview() {
	const users = useUsers();
	const locked = useLockedEmails();
	const [settings] = useProgramSettings();
	const offices = useOffices();
	const taxes = useTaxRates();
	const accounts = useBankAccounts();
	const bankTypes = useBankTypes();
	const paymentTypes = usePaymentTypes();
	const sequences = useNumberSequences();
	const tiers = useSurchargeCalcs();

	const facts = useMemo(() => {
		const live = <T extends { ynDeleted: boolean }>(rows: T[]) =>
			rows.filter((r) => !r.ynDeleted);
		const activeUsers = users.filter((u) => u.ynIsActive).length;
		const lockedUsers = users.filter((u) =>
			locked.has(u.Email.toLowerCase()),
		).length;
		const liveOffices = live(offices);
		const activeOffices = liveOffices.filter((o) => o.ynIsActive).length;
		const liveTaxes = live(taxes);
		const defaultTax = taxes.find((t) => t.id === settings?.fkTaxRateID);
		const trustType = new Set(
			bankTypes.filter((t) => t.SystemCode === "trust").map((t) => t.id),
		);
		const liveAccounts = live(accounts).filter((a) => a.ynIsActive);
		const trustAccounts = liveAccounts.filter((a) =>
			trustType.has(a.fkBankTypeID),
		).length;
		const livePaymentTypes = live(paymentTypes).filter((p) => p.ynIsActive);
		const refundTypes = livePaymentTypes.filter((p) => p.ynRefund).length;
		const unset = sequences.filter(
			(s) => nextSequenceNumber(s) === undefined,
		).length;
		const seq = (code: string) => {
			const s = sequences.find((x) => x.SequenceCode === code);
			return s ? nextSequenceNumber(s) : undefined;
		};
		const nextReceipt = seq("receipt");
		const nextFile = seq("file-number");
		const liveTiers = live(tiers);
		const activeTiers = liveTiers.filter((t) => t.ynIsActive).length;
		const missingImages = [
			!settings?.LetterHeadFile && "letterhead",
			!settings?.SignatureFile && "signature",
		].filter(Boolean) as string[];

		const byId: Record<string, Check> = {
			users: {
				summary: `${plural(activeUsers, "active user")}, ${users.length - activeUsers} inactive`,
				attention:
					lockedUsers > 0
						? `${plural(lockedUsers, "account")} locked`
						: undefined,
			},
			settings: {
				summary: settings
					? `${settings.CompanyName}, cheques clear in ${plural(settings.DaysChequeClears, "day")}, ${settings.LoginTimeoutMin} min session timeout`
					: "Company not named",
				attention:
					missingImages.length > 0
						? `No ${missingImages.join(" or ")} image`
						: undefined,
			},
			offices: {
				summary: `${plural(activeOffices, "active office")}, ${liveOffices.length - activeOffices} inactive`,
			},
			"tax-rates": {
				summary: `${plural(liveTaxes.filter((t) => t.ynIsActive).length, "active rate")}${
					defaultTax
						? `, default ${defaultTax.TaxRateName}${defaultTax.TaxRateName.includes("%") ? "" : ` ${defaultTax.TaxRate}%`}`
						: ""
				}`,
				attention: defaultTax ? undefined : "No default rate",
			},
			"bank-accounts": {
				summary: `${plural(liveAccounts.length, "active account")}: ${trustAccounts} trust, ${liveAccounts.length - trustAccounts} general`,
			},
			"payment-types": {
				summary: `${plural(livePaymentTypes.length, "active payment type")}: ${livePaymentTypes.length - refundTypes} for receipts, ${refundTypes} for refunds`,
			},
			"number-sequences": {
				summary: [
					nextReceipt !== undefined ? `Next receipt #${nextReceipt}` : "",
					nextFile !== undefined ? `next file #${nextFile}` : "",
					plural(sequences.length, "sequence"),
				]
					.filter(Boolean)
					.join(", "),
				attention:
					unset > 0
						? `${plural(unset, "sequence")} without a start number`
						: undefined,
			},
			surcharge: {
				summary: `${plural(activeTiers, "active tier")}, ${liveTiers.length - activeTiers} inactive`,
			},
			catalogs: {
				summary: `${plural(CATALOGS.length, "catalog")}: ${CATALOGS.slice(0, 4)
					.map((c) => c.title)
					.join(", ")} and more`,
			},
		};
		return {
			byId,
			activeUsers,
			lockedUsers,
			liveAccounts: liveAccounts.length,
			trustAccounts,
			paymentTypes: livePaymentTypes.length,
			refundTypes,
		};
	}, [
		users,
		locked,
		settings,
		offices,
		taxes,
		accounts,
		bankTypes,
		paymentTypes,
		sequences,
		tiers,
	]);

	const sections = SETUP_SECTIONS.filter((s) => s.id !== "overview");
	const attention = sections.filter((s) => facts.byId[s.id]?.attention);

	return (
		<PageBody data-testid="page-firm-setup-overview">
			<PageHeader
				breadcrumbs={[{ label: "Firm Setup" }]}
				description="How the firm is configured. Open a section to change it."
				title="Overview"
			/>
			<div className="flex flex-col gap-6">
				<StatStrip
					aria-label="Firm setup at a glance"
					data-testid="pnl-firm-setup-overview-kpis"
				>
					<StatTile
						count={attention.length}
						data-testid="pnl-firm-setup-overview-kpis-attention"
						emphasis
						hint={
							attention.length > 0
								? attention.map((s) => s.label).join(", ")
								: `All ${sections.length} sections look fine`
						}
						icon={<TriangleAlert {...ICON} />}
						label="Needs attention"
						tone={attention.length > 0 ? "warning" : "brand"}
						value={attention.length}
					/>
					<StatTile
						count={facts.activeUsers}
						data-testid="pnl-firm-setup-overview-kpis-users"
						hint={
							facts.lockedUsers > 0
								? `${plural(facts.lockedUsers, "account")} locked`
								: "No account locked"
						}
						href="/firm-setup/users"
						icon={<Users {...ICON} />}
						label="Active users"
						tone="brand"
						value={facts.activeUsers}
					/>
					<StatTile
						count={facts.liveAccounts}
						data-testid="pnl-firm-setup-overview-kpis-bank-accounts"
						hint={`Active: ${facts.trustAccounts} trust, ${facts.liveAccounts - facts.trustAccounts} general`}
						href="/firm-setup/bank-accounts"
						icon={<Landmark {...ICON} />}
						label="Bank accounts"
						tone="neutral"
						value={facts.liveAccounts}
					/>
					<StatTile
						count={facts.paymentTypes}
						data-testid="pnl-firm-setup-overview-kpis-payment-types"
						hint={`${facts.paymentTypes - facts.refundTypes} receipts, ${facts.refundTypes} refunds`}
						href="/firm-setup/payment-types"
						icon={<CreditCard {...ICON} />}
						label="Payment types"
						tone="neutral"
						value={facts.paymentTypes}
					/>
				</StatStrip>
				<Checklist
					data-testid="pnl-firm-setup-overview-checklist"
					summary={`${sections.length - attention.length} of ${sections.length} ok`}
					title="Configuration checklist"
				>
					{sections.map((s) => {
						const check = facts.byId[s.id];
						return (
							<ChecklistRow
								data-row="setup-section"
								data-section={s.id}
								data-testid={`firm-setup-overview-link-${s.id}`}
								href={s.href}
								icon={<s.icon {...ICON} />}
								key={s.id}
								label={s.label}
								note={check?.attention}
								state={check?.attention ? "attention" : "ok"}
								summary={check?.summary ?? ""}
							/>
						);
					})}
				</Checklist>
			</div>
		</PageBody>
	);
}
