"use client";

import { Suspense } from "react";
import { Link, PageBody, PageHeader } from "@/shared/ui";
import { KitButtons } from "./buttons";
import { KitDialogSample } from "./dialog-sample";
import { KitFeedback } from "./feedback";
import { KitFields } from "./fields";
import { KitHomeSample } from "./home-sample";
import { KitListSample } from "./list-sample";
import { KitOverviewSample } from "./overview-sample";
import { KitTokens } from "./tokens";

const CHAPTERS = [
	{ id: "kit-tokens", label: "Tokens" },
	{ id: "kit-buttons", label: "Buttons" },
	{ id: "kit-fields", label: "Fields" },
	{ id: "kit-feedback", label: "Feedback" },
	{ id: "kit-list", label: "List" },
	{ id: "kit-overview", label: "Overview" },
	{ id: "kit-dialog", label: "Dialog form" },
	{ id: "kit-home", label: "Home" },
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
			<KitHomeSample />
		</PageBody>
	);
}

/** /_kit: foundation components and screen patterns (not linked from any user page). */
export default function KitPage() {
	return (
		<Suspense fallback={null}>
			<Kit />
		</Suspense>
	);
}
