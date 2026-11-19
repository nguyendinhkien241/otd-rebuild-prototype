"use client";

import { Link, PageBody, PageHeader } from "@/shared/ui";
import { KitButtons } from "./buttons";
import { KitDashboardParts } from "./dashboard-parts";
import { KitDialogSample } from "./dialog-sample";
import { KitFeedback } from "./feedback";
import { KitFields } from "./fields";
import { KitHomeSample } from "./home-sample";
import { KitListSample } from "./list-sample";
import { KitOverviewSample } from "./overview-sample";
import { KitSharedSample } from "./shared-sample";
import { KitTokens } from "./tokens";

const CHAPTERS = [
	{ id: "kit-tokens", label: "Tokens" },
	{ id: "kit-buttons", label: "Buttons" },
	{ id: "kit-fields", label: "Fields" },
	{ id: "kit-feedback", label: "Feedback" },
	{ id: "kit-list", label: "List" },
	{ id: "kit-overview", label: "Overview" },
	{ id: "kit-dialog", label: "Dialog form" },
	{ id: "kit-dashboard", label: "Dashboard parts" },
	{ id: "kit-home", label: "Home" },
	{ id: "kit-shared", label: "Shared patterns" },
];

function Kit() {
	return (
		<PageBody data-testid="page-kit">
			<PageHeader
				description="Every component of the foundation in its states, and one sample of each screen pattern in DESIGN.md §5. Modules build only from these parts."
				title="Foundation kit"
			>
				<nav
					aria-label="Kit chapters"
					className="text-body flex flex-wrap gap-x-5 gap-y-1"
				>
					{CHAPTERS.map((c) => (
						<Link data-testid={`kit-nav-${c.id}`} href={`#${c.id}`} key={c.id}>
							{c.label}
						</Link>
					))}
				</nav>
			</PageHeader>
			<KitTokens />
			<KitButtons />
			<KitFields />
			<KitFeedback />
			<KitListSample />
			<KitOverviewSample />
			<KitDialogSample />
			<KitDashboardParts />
			<KitHomeSample />
			<KitSharedSample />
		</PageBody>
	);
}

/** /_kit: foundation components and screen patterns (not linked from any user page).
 *  The app shell's <Suspense> covers useSearchParams (?edit=1, ?dialog=kit-form, ?dialog=kit-reason). */
export default function KitPage() {
	return <Kit />;
}
