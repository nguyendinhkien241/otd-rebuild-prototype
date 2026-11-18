"use client";

import { useSearchParams } from "next/navigation";
import { ClientForm } from "@/features/clients-core";

/** `/clients/new`: the same form as the edit page, in create mode. `?lastname=` fills Last Name. */
export default function ClientsNew() {
	const params = useSearchParams();
	return <ClientForm defaultLastname={params?.get("lastname") ?? undefined} />;
}
