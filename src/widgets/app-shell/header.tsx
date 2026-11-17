"use client";

import type { SessionUser } from "@/shared/lib/session";
import { GlobalSearch } from "./global-search";
import { UserMenu } from "./user-menu";

/** 56px header: global search on the left, the signed-in user on the right. */
export function Header({ user }: { user: SessionUser }) {
	return (
		<header className="h-header border-line px-page flex shrink-0 items-center justify-between gap-6 border-b">
			<GlobalSearch />
			<UserMenu user={user} />
		</header>
	);
}
