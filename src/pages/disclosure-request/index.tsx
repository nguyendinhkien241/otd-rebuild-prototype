"use client";

import { useParams, useRouter, useSearchParams } from "next/navigation";
import { requestStatus, useDisclosureData } from "@/features/disclosure-flow";
import { Button, EmptyState, Link, PageBody, PageHeader } from "@/shared/ui";
import { RequestForm } from "./ui/request-form";
import { RequestView } from "./ui/request-view";

/** SCR-DISC-01: `/disclosure/new?case=<id>` creates a request; `/disclosure/<id>` edits an unsent one or shows a sent or cancelled one. */
export default function DisclosureRequestPage() {
	const router = useRouter();
	const params = useParams<{ id: string }>();
	const search = useSearchParams();
	const data = useDisclosureData();
	const id = params?.id ?? "";

	if (id === "new") {
		const caseId = search?.get("case") ?? "";
		if (!data.cases.some((c) => c.id === caseId))
			return (
				<PageBody data-testid="page-disclosure-request">
					<PageHeader
						breadcrumbs={[
							{ label: "Disclosure", href: "/disclosure" },
							{ label: "New" },
						]}
						title="Disclosure Request"
					/>
					<EmptyState
						action={
							<Button
								data-testid="disclosure-request-btn-cases"
								onPress={() => router.push("/cases")}
								variant="secondary"
							>
								Go to Cases
							</Button>
						}
						title="Open a case and choose Disclosure Request to start a request."
					/>
				</PageBody>
			);
		return (
			<RequestForm
				additional={search?.get("additional") === "1"}
				caseId={caseId}
				d={undefined}
				data={data}
				key="new"
			/>
		);
	}

	const d = data.disclosures.find((x) => x.id === id);
	if (!d)
		return (
			<PageBody data-testid="page-disclosure-request">
				<PageHeader
					breadcrumbs={[{ label: "Disclosure", href: "/disclosure" }]}
					title="Disclosure Request"
				/>
				<EmptyState
					action={
						<Link data-testid="disclosure-request-link-back" href="/disclosure">
							Back to Disclosure
						</Link>
					}
					title="This request does not exist."
				/>
			</PageBody>
		);

	const status = requestStatus(d, data.lines);
	if (status === "Unsent")
		return (
			<RequestForm
				additional={d.ynAdditional}
				caseId={d.fkTicketFileNumberID}
				d={d}
				data={data}
				key={d.id}
			/>
		);
	return <RequestView d={d} data={data} key={d.id} status={status} />;
}
