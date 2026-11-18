"use client";

import { usePathname, useRouter } from "next/navigation";
import {
	type ReactNode,
	Suspense,
	useEffect,
	useSyncExternalStore,
} from "react";
import { BARE_ROUTES } from "@/app/nav";
import { useSession } from "@/shared/lib/session";
import { Header } from "./header";
import { Sidebar } from "./sidebar";

/** One shell for every page: fixed sidebar and a 56px header; the page scrolls inside <main>.
 *  Bare routes (sign-in) render without the shell; signed out elsewhere goes to the sign-in page.
 *  The page area sits in one <Suspense>, so pages may call useSearchParams (useDialogParam, useEditParam)
 *  without their own boundary and `next build` still prerenders. */
const noop = () => () => {};

/** False on the server and during hydration, true after. The stored session (sessionStorage) is only known
 *  on the client, so the shell waits for it: a STAFF session never flashes the default ADMIN's name or pages. */
function useHydrated(): boolean {
	return useSyncExternalStore(
		noop,
		() => true,
		() => false,
	);
}

export function AppShell({ children }: { children: ReactNode }) {
	const pathname = usePathname() ?? "/";
	const router = useRouter();
	const user = useSession();
	const hydrated = useHydrated();
	const bare = BARE_ROUTES.some(
		(r) => pathname === r || pathname.startsWith(`${r}/`),
	);

	useEffect(() => {
		if (!bare && user === null) router.replace("/login");
	}, [bare, user, router]);

	if (bare) return <Suspense fallback={null}>{children}</Suspense>;
	if (!hydrated) return <div className="bg-paper h-dvh" />;
	if (!user) return null;
	return (
		<div className="bg-paper flex h-dvh overflow-hidden">
			<a
				className="focus-visible:bg-paper focus-visible:text-fg focus-visible:border-line sr-only focus-visible:not-sr-only focus-visible:fixed focus-visible:top-2 focus-visible:left-2 focus-visible:z-50 focus-visible:rounded-md focus-visible:border focus-visible:px-3 focus-visible:py-2"
				data-testid="shell-skip-link"
				href="#main"
			>
				Skip to content
			</a>
			<Sidebar role={user.role} />
			<div className="flex min-h-0 min-w-0 flex-1 flex-col">
				<Header user={user} />
				{/* relative: absolutely positioned descendants (sr-only text) stay inside the scroll root */}
				<main className="relative min-h-0 flex-1 overflow-y-auto" id="main">
					<Suspense fallback={null}>{children}</Suspense>
				</main>
			</div>
		</div>
	);
}
