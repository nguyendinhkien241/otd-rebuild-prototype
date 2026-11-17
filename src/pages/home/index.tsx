"use client";

import { useSession } from "@/shared/lib/session";
import { EmptyState, PageBody, PageHeader } from "@/shared/ui";
import { TODAY } from "./today";

/** Home page by role (DESIGN.md §5 "Trang đầu"): the TODAY blocks the signed-in role may see. */
export default function HomePage() {
	const role = useSession()?.role;
	const blocks = TODAY.filter(
		(t) => !t.roles || (role !== undefined && t.roles.includes(role)),
	);
	return (
		<PageBody data-testid="page-home">
			<PageHeader title="Today" />
			{blocks.length === 0 ? (
				<EmptyState
					data-testid="home-empty"
					title="Nothing needs your attention today."
				/>
			) : (
				<div className="grid grid-cols-2 gap-x-10 gap-y-10 xl:grid-cols-3">
					{blocks.map(({ id, Widget }) => (
						<Widget key={id} />
					))}
				</div>
			)}
		</PageBody>
	);
}
