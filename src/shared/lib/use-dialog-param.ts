"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";

export interface DialogParamOptions {
	/** The dialog's own params (`ticket`, `task`, `line`…): removed with `dialog` on close. Every other param
	 *  (`edit`, `tab`, `case`, `account`, `month`…) is kept. */
	clear?: string[];
}

/** Open state of a dialog addressable as `?dialog=<slug>`:
 *  `const d = useDialogParam("cases-ticket", { clear: ["ticket"] })` then
 *  `<FormDialog isOpen={d.isOpen} onOpenChange={d.onOpenChange} …>` and `<Button onPress={() => d.openWith({ ticket: id })}>`.
 *  Opening and closing replace the URL (no history entry). The app shell already wraps every page in <Suspense>. */
export function useDialogParam(slug: string, options: DialogParamOptions = {}) {
	const router = useRouter();
	const pathname = usePathname() ?? "/";
	const params = useSearchParams();
	const isOpen = params?.get("dialog") === slug;

	const go = (open: boolean, extra?: Record<string, string>) => {
		const next = new URLSearchParams(params?.toString() ?? "");
		if (open) {
			next.set("dialog", slug);
			for (const [k, v] of Object.entries(extra ?? {})) next.set(k, v);
		} else {
			next.delete("dialog");
			for (const k of options.clear ?? []) next.delete(k);
		}
		const qs = next.toString();
		router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
	};

	return {
		isOpen,
		onOpenChange: (open: boolean) => go(open),
		/** Open (ignores arguments, so `onPress={d.open}` works). */
		open: () => go(true),
		/** Open, setting the dialog's own params too: `d.openWith({ ticket: "tkt-0002" })`. */
		openWith: (extra: Record<string, string>) => go(true, extra),
		/** Close: removes `dialog` and the `clear` params. */
		close: () => go(false),
	};
}
