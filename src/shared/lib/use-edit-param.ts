"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";

/** Edit mode of an entity overview ("view first, edit after", DESIGN.md §5): `?edit=1` in the URL.
 *  `startEdit` / `stopEdit` replace the URL (no history entry) and keep the other query params. */
export function useEditParam() {
	const params = useSearchParams();
	const router = useRouter();
	const pathname = usePathname() ?? "/";
	const isEditing = params?.get("edit") === "1";
	const go = (edit: boolean) => {
		const next = new URLSearchParams(params?.toString() ?? "");
		if (edit) next.set("edit", "1");
		else next.delete("edit");
		const q = next.toString();
		router.replace(q ? `${pathname}?${q}` : pathname, { scroll: false });
	};
	return { isEditing, startEdit: () => go(true), stopEdit: () => go(false) };
}
