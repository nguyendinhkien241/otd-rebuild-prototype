"use client";

import { useSession } from "@/shared/lib/session";
import { EmptyState, PageBody, PageHeader } from "@/shared/ui";
import { TODAY, type TodayItem } from "./today";

const SPAN: Record<number, string> = {
	3: "col-span-3",
	4: "col-span-4",
	6: "col-span-6",
	8: "col-span-8",
	12: "col-span-12",
};

/** Bento rows on a 12-column grid, in priority order: a block takes 4 columns, a wide block 8; a row that does
 *  not fill 12 columns shares them evenly; the wide block of a row sits on its left. */
function bento(blocks: TodayItem[]): { item: TodayItem; span: number }[][] {
	const rows: TodayItem[][] = [];
	let row: TodayItem[] = [];
	let used = 0;
	for (const b of blocks) {
		const w = b.wide ? 8 : 4;
		if (used + w > 12) {
			rows.push(row);
			row = [];
			used = 0;
		}
		row.push(b);
		used += w;
	}
	if (row.length) rows.push(row);
	return rows.map((r) => {
		const total = r.reduce((s, b) => s + (b.wide ? 8 : 4), 0);
		const ordered = [...r].sort((a, b) => Number(!!b.wide) - Number(!!a.wide));
		if (total === 12)
			return ordered.map((item) => ({ item, span: item.wide ? 8 : 4 }));
		const even = 12 / ordered.length;
		return ordered.map((item) => ({ item, span: SPAN[even] ? even : 12 }));
	});
}

const longDate = () =>
	new Date().toLocaleDateString("en-US", {
		weekday: "long",
		month: "long",
		day: "numeric",
		year: "numeric",
	});

/** Home dashboard by role (DESIGN.md §5 "Trang đầu", v5 bento): the TODAY blocks the signed-in role may see,
 *  most urgent first, as 1px hairline cards on a 12-column grid with equal heights per row. */
export default function HomePage() {
	const session = useSession();
	const role = session?.role;
	const blocks = TODAY.filter(
		(t) => !t.roles || (role !== undefined && t.roles.includes(role)),
	);
	const firstName = session?.name.split(" ")[0];

	return (
		<PageBody data-testid="page-home">
			<PageHeader
				meta={
					firstName ? `${longDate()} · Signed in as ${firstName}` : longDate()
				}
				title="Today"
			/>
			{blocks.length === 0 ? (
				<EmptyState
					data-testid="home-empty"
					title="Nothing needs your attention today."
				/>
			) : (
				<div className="grid grid-cols-12 gap-4" data-testid="pnl-today-blocks">
					{bento(blocks).flatMap((r) =>
						r.map(({ item: { id, Widget }, span }) => (
							<div
								className={`${SPAN[span]} flex min-w-0 flex-col *:flex-1`}
								data-block={id}
								key={id}
							>
								<Widget />
							</div>
						)),
					)}
				</div>
			)}
		</PageBody>
	);
}
