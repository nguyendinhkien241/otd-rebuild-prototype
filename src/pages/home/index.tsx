import { TODAY } from "./today";

/** Trang đầu theo vai (DESIGN.md §5 "Trang đầu"). Bước dựng nền dựng lại bằng PageHeader, EmptyState và lọc theo vai. */
export default function HomePage() {
	return (
		<main data-testid="page-home">
			<h1>Today</h1>
			{TODAY.length === 0 ? (
				<p data-testid="home-empty">Nothing needs your attention today.</p>
			) : (
				TODAY.map(({ id, Widget }) => (
					<section key={id} data-testid={`today-${id}`}>
						<Widget />
					</section>
				))
			)}
		</main>
	);
}
