"use client";

import {
	BookOpen,
	Building,
	CreditCard,
	Hash,
	Landmark,
	Percent,
	Scale,
	SlidersHorizontal,
	Users,
} from "lucide-react";
import type { ReactNode } from "react";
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
import { CATALOGS, useLockedEmails } from "@/features/firm-setup-core";
import { formatMoney } from "@/shared/lib/format";
import { useSession } from "@/shared/lib/session";
import {
	LinkCard,
	type LinkCardStatus,
	PageBody,
	PageHeader,
} from "@/shared/ui";

interface Section {
	id: string;
	title: string;
	href: string;
	icon: ReactNode;
	figure: ReactNode;
	detail?: ReactNode;
	status?: LinkCardStatus;
	adminOnly: boolean;
}

const ICON = { strokeWidth: 1.75 } as const;
const plural = (n: number, one: string, many = `${one}s`) =>
	`${n} ${n === 1 ? one : many}`;

/** Firm Setup overview (v5 exploration): one card per section, each summarising the section's own records and
 *  linking into it. ROLE-STAFF sees only the sections it may maintain (Surcharge, Catalogs; ruling R18). */
export default function FirmSetupOverviewPage() {
	const isAdmin = useSession()?.role === "ROLE-ADMIN";
	const users = useUsers();
	const locked = useLockedEmails();
	const [settings] = useProgramSettings();
	const offices = useOffices().filter((o) => !o.ynDeleted);
	const taxes = useTaxRates().filter((t) => !t.ynDeleted);
	const accounts = useBankAccounts().filter((a) => !a.ynDeleted);
	const bankTypes = useBankTypes();
	const paymentTypes = usePaymentTypes().filter((p) => !p.ynDeleted);
	const sequences = useNumberSequences();
	const tiers = useSurchargeCalcs().filter((t) => !t.ynDeleted);

	const activeUsers = users.filter((u) => u.ynIsActive).length;
	const lockedUsers = users.filter((u) => locked.has(u.Email)).length;
	const activeOffices = offices.filter((o) => o.ynIsActive);
	const closedOffices = offices.filter((o) => !o.ynIsActive);
	const defaultTax = taxes.find((t) => t.id === settings?.fkTaxRateID);
	const trustType = new Set(
		bankTypes.filter((t) => t.SystemCode === "trust").map((t) => t.id),
	);
	const liveAccounts = accounts.filter((a) => a.ynIsActive);
	const trustAccounts = liveAccounts.filter((a) =>
		trustType.has(a.fkBankTypeID),
	).length;
	const livePaymentTypes = paymentTypes.filter((p) => p.ynIsActive);
	const refundTypes = livePaymentTypes.filter((p) => p.ynRefund).length;
	const seq = (code: string) =>
		sequences.find((s) => s.SequenceCode === code);
	const receipt = seq("receipt");
	const fileNo = seq("file-number");
	const nextReceipt = receipt ? nextSequenceNumber(receipt) : undefined;
	const nextFile = fileNo ? nextSequenceNumber(fileNo) : undefined;
	const unset = sequences.filter(
		(s) => nextSequenceNumber(s) === undefined,
	).length;
	const liveTiers = tiers
		.filter((t) => t.ynIsActive)
		.sort((a, b) => a.LowerRange - b.LowerRange);
	const lastTier = liveTiers[liveTiers.length - 1];
	const missingImages = [
		!settings?.LetterHeadFile && "letterhead",
		!settings?.SignatureFile && "signature",
	].filter(Boolean) as string[];

	const sections: Section[] = [
		{
			id: "users",
			title: "Users",
			href: "/firm-setup/users",
			icon: <Users {...ICON} />,
			figure: plural(activeUsers, "active user"),
			detail: `${users.length - activeUsers} inactive`,
			status:
				lockedUsers > 0
					? {
							tone: "warning",
							text: `${plural(lockedUsers, "account")} locked after failed sign-ins`,
						}
					: undefined,
			adminOnly: true,
		},
		{
			id: "settings",
			title: "Settings",
			href: "/firm-setup/settings",
			icon: <SlidersHorizontal {...ICON} />,
			figure: settings?.CompanyName ?? "Company not named",
			detail: settings
				? `Cheques clear in ${plural(settings.DaysChequeClears, "day")} · ${settings.LoginTimeoutMin} min timeout`
				: undefined,
			status:
				missingImages.length > 0
					? {
							tone: "warning",
							text: `No ${missingImages.join(" or ")} image uploaded`,
						}
					: undefined,
			adminOnly: true,
		},
		{
			id: "offices",
			title: "Offices",
			href: "/firm-setup/offices",
			icon: <Building {...ICON} />,
			figure: plural(activeOffices.length, "active office"),
			detail: activeOffices
				.map((o) => o.ShortForm || o.City)
				.slice(0, 4)
				.join(", "),
			status:
				closedOffices.length > 0
					? {
							tone: "note",
							text: `Inactive: ${closedOffices.map((o) => o.OfficeName).join(", ")}`,
						}
					: undefined,
			adminOnly: true,
		},
		{
			id: "tax-rates",
			title: "Tax Rates",
			href: "/firm-setup/tax-rates",
			icon: <Percent {...ICON} />,
			figure: defaultTax
				? defaultTax.TaxRateName.includes("%")
					? defaultTax.TaxRateName
					: `${defaultTax.TaxRateName} ${defaultTax.TaxRate}%`
				: "No default rate",
			detail: `Default rate · ${plural(taxes.filter((t) => t.ynIsActive).length, "active rate")}`,
			status: defaultTax
				? undefined
				: { tone: "warning", text: "Pick a default rate in Settings" },
			adminOnly: true,
		},
		{
			id: "bank-accounts",
			title: "Bank Accounts",
			href: "/firm-setup/bank-accounts",
			icon: <Landmark {...ICON} />,
			figure: plural(liveAccounts.length, "active account"),
			detail: `${liveAccounts.length - trustAccounts} general · ${trustAccounts} trust`,
			adminOnly: true,
		},
		{
			id: "payment-types",
			title: "Payment Types",
			href: "/firm-setup/payment-types",
			icon: <CreditCard {...ICON} />,
			figure: plural(livePaymentTypes.length, "active type"),
			detail: `${livePaymentTypes.length - refundTypes} for receipts · ${refundTypes} for refunds`,
			adminOnly: true,
		},
		{
			id: "number-sequences",
			title: "Number Sequences",
			href: "/firm-setup/number-sequences",
			icon: <Hash {...ICON} />,
			figure:
				nextReceipt !== undefined
					? `Next receipt #${nextReceipt}`
					: "Receipt number not set",
			detail:
				nextFile !== undefined ? `Next file #${nextFile}` : "File number not set",
			status:
				unset > 0
					? {
							tone: "warning",
							text: `${plural(unset, "sequence")} without a start number`,
						}
					: undefined,
			adminOnly: true,
		},
		{
			id: "surcharge",
			title: "Surcharge",
			href: "/firm-setup/surcharge",
			icon: <Scale {...ICON} />,
			figure: plural(liveTiers.length, "active tier"),
			detail:
				liveTiers.length > 0
					? `From ${formatMoney(liveTiers[0]?.LowerRange)}${lastTier?.UpperRange !== undefined ? ` to ${formatMoney(lastTier.UpperRange)}` : " up"}`
					: undefined,
			adminOnly: false,
		},
		{
			id: "catalogs",
			title: "Catalogs",
			href: "/firm-setup/catalogs",
			icon: <BookOpen {...ICON} />,
			figure: plural(CATALOGS.length, "catalog"),
			detail: CATALOGS.slice(0, 4)
				.map((c) => c.title)
				.join(", "),
			adminOnly: false,
		},
	];
	const shown = sections.filter((s) => isAdmin || !s.adminOnly);

	return (
		<PageBody data-testid="page-firm-setup-overview">
			<PageHeader
				description="Firm-wide records that cases, billing, payments and trust read from. Open a section to change it."
				title="Firm Setup"
			/>
			<section
				aria-label="Firm setup sections"
				className="grid grid-cols-3 gap-4"
				data-testid="pnl-firm-setup-sections"
			>
				{shown.map((s) => (
					<LinkCard
						data-testid={`card-firm-setup-${s.id}`}
						detail={s.detail}
						figure={s.figure}
						href={s.href}
						icon={s.icon}
						key={s.id}
						status={s.status}
						title={s.title}
					/>
				))}
			</section>
		</PageBody>
	);
}
