"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";

/** Open state of a dialog addressable as `?dialog=<slug>`:
 *  `const d = useDialogParam("case-create")` then `<FormDialog isOpen={d.isOpen} onOpenChange={d.onOpenChange} …>`
 *  and `<Button onPress={d.open}>`. The app shell already wraps every page in <Suspense> (useSearchParams). */
export function useDialogParam(slug: string) {
	const router = useRouter();
	const pathname = usePathname() ?? "/";
	const params = useSearchParams();
	const isOpen = params?.get("dialog") === slug;

	const onOpenChange = (open: boolean) => {
		const next = new URLSearchParams(params?.toString() ?? "");
		if (open) next.set("dialog", slug);
		else next.delete("dialog");
		const qs = next.toString();
		router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
	};

	return {
		isOpen,
		onOpenChange,
		open: () => onOpenChange(true),
		close: () => onOpenChange(false),
	};
}
