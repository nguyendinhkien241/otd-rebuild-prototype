"use client";

import { useAgentCompanies } from "@/entities/agent-company";
import { useBillingCompanies } from "@/entities/billing-company";
import type { Client } from "@/entities/client";
import { useContactMethods } from "@/entities/contact-method";
import { useGenders } from "@/entities/gender";
import { useInterpreteurs } from "@/entities/interpreteur";
import { useLicenceTypes } from "@/entities/licence-type";
import { useSources } from "@/entities/source";
import type { SelectOption } from "@/shared/ui";

interface Row {
	id: string;
	ynIsActive: boolean;
	ynDeleted: boolean;
}

/** Active, not deleted entries, plus the one the record already has even when it was switched off (CBR-21). */
function options<T extends Row>(
	rows: T[],
	label: (r: T) => string,
	current: string | undefined,
): SelectOption[] {
	return rows
		.filter((r) => (r.ynIsActive && !r.ynDeleted) || r.id === current)
		.map((r) => ({ id: r.id, label: label(r) }))
		.sort((a, b) => a.label.localeCompare(b.label));
}

/** Choice lists of the client form. */
export function useClientOptions(client?: Client) {
	const licenceTypes = useLicenceTypes();
	const genders = useGenders();
	const contactMethods = useContactMethods();
	const sources = useSources();
	const languages = useInterpreteurs();
	const agentCompanies = useAgentCompanies();
	const billingCompanies = useBillingCompanies();
	return {
		licenceTypes: options(
			licenceTypes,
			(r) => r.Description,
			client?.fkLicenceTypeID,
		),
		genders: options(genders, (r) => r.Gender, client?.fkGenderID),
		contactMethods: options(
			contactMethods,
			(r) => r.Description,
			client?.fkContactMethod,
		),
		sources: options(sources, (r) => r.Source, client?.fkSourceID),
		languages: options(languages, (r) => r.Language, client?.fkLanguageID),
		agentCompanies: options(
			agentCompanies,
			(r) => r.CompanyName,
			client?.fkCompanyID,
		),
		billingCompanies: options(
			billingCompanies,
			(r) => r.CompanyName,
			client?.kBillingCompanyID,
		),
		/** BR-CLI-12: DISCRETE is recognised by its system code, not by its label. */
		discreteIds: new Set(
			contactMethods
				.filter((m) => m.SystemCode === "discrete")
				.map((m) => m.id),
		),
	};
}
