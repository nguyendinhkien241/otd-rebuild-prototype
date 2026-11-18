"use client";

import type { Client } from "@/entities/client";
import { ClientForm } from "@/features/clients-core";
import { useEditParam } from "@/shared/lib/use-edit-param";

/** `/clients/[id]?edit=1`: the shared client form; Save and Cancel both go back to the view. */
export function ClientEdit({ client }: { client: Client }) {
	const { stopEdit } = useEditParam();
	return <ClientForm client={client} onDone={stopEdit} />;
}
