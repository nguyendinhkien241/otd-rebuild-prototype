"use client";

import { useParams } from "next/navigation";
import { useClients } from "@/entities/client";
import { useSession } from "@/shared/lib/session";
import { useEditParam } from "@/shared/lib/use-edit-param";
import { EmptyState, NoAccess, PageBody, PageHeader } from "@/shared/ui";
import { ClientEdit } from "./edit";
import { ClientOverview } from "./overview";

/** `/clients/[id]`: view first (SCR-CLI-08), `?edit=1` opens the form (SCR-CLI-01). */
export default function ClientsDetail() {
	const params = useParams<{ id: string }>();
	const id = params?.id ?? "";
	const session = useSession();
	const { isEditing } = useEditParam();
	const client = useClients().find((c) => c.id === id);

	if (!client) {
		return (
			<PageBody data-testid="page-clients-detail">
				<PageHeader
					breadcrumbs={[{ label: "Clients", href: "/clients" }]}
					title="Client"
				/>
				<EmptyState title="This client was not found." />
			</PageBody>
		);
	}

	// A deleted client opens for administrators only, read-only.
	if (client.ynDeleted && session?.role !== "ROLE-ADMIN") {
		return (
			<PageBody data-testid="page-clients-detail">
				<PageHeader title="Client" />
				<NoAccess backHref="/clients" backLabel="Back to Clients" />
			</PageBody>
		);
	}

	if (isEditing && !client.ynDeleted) return <ClientEdit client={client} />;
	return <ClientOverview client={client} />;
}
