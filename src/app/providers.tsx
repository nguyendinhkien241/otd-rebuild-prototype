"use client";

import { useRouter } from "next/navigation";
import type { ReactNode } from "react";
import { I18nProvider, RouterProvider, ToastRegionHost } from "@/shared/ui";

/** App-level providers: client-side navigation for React Aria links, Canadian English locale, toasts. */
export function Providers({ children }: { children: ReactNode }) {
	const router = useRouter();
	return (
		<RouterProvider navigate={(href) => router.push(href)}>
			<I18nProvider locale="en-CA">
				{children}
				<ToastRegionHost />
			</I18nProvider>
		</RouterProvider>
	);
}
