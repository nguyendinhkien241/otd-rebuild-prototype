"use client";

import { useRouter } from "next/navigation";
import { type ReactNode, useEffect } from "react";
import { useSession } from "@/shared/lib/session";

/** Wraps an admin-only Firm Setup page. ROLE-STAFF who open the URL are sent to the catalogs they may use
 *  (controller ruling R18) and nothing is drawn meanwhile. */
export function AdminOnly({ children }: { children: ReactNode }) {
	const router = useRouter();
	const role = useSession()?.role;
	const allowed = role === "ROLE-ADMIN";
	useEffect(() => {
		if (role && !allowed) router.replace("/firm-setup/catalogs");
	}, [role, allowed, router]);
	return allowed ? children : null;
}
