"use client";

import { FileWarning, PackageCheck, Send } from "lucide-react";
import {
	useOverdueRows,
	useReadyRows,
	useUnsentRows,
} from "@/features/disclosure-flow";
import { formatDate, localDate } from "@/shared/lib/format";
import { TodayCard, TodayLine } from "@/shared/ui";

const lastName = (client: string) => client.split(",")[0] ?? client;

/** Home block "Overdue disclosure" (REQ-DISC-13, BR-DISC-17): oldest request first. */
export function OverdueDisclosureToday() {
	const rows = useOverdueRows();
	return (
		<TodayCard
			caption={rows.length === 1 ? "request past due" : "requests past due"}
			count={rows.length}
			data-testid="card-disclosure-overdue"
			href="/disclosure/overdue"
			icon={<FileWarning strokeWidth={1.75} />}
			linkLabel="Open overdue list"
			title="Overdue disclosure"
			tone="danger"
		>
			{rows.slice(0, 5).map((r) => (
				<TodayLine aside={`${r.days} days`} asideTone="danger" key={r.key}>
					{`${lastName(r.client)} · ${r.ticket.POT}`}
				</TodayLine>
			))}
		</TodayCard>
	);
}

/** Home block "Ready for pickup" (REQ-DISC-14, BR-DISC-27): nearest court date first. */
export function ReadyForPickupToday() {
	const rows = useReadyRows();
	return (
		<TodayCard
			caption={
				rows.length === 1
					? "ticket with disclosure to pick up"
					: "tickets with disclosure to pick up"
			}
			count={rows.length}
			data-testid="card-disclosure-ready"
			href="/disclosure/ready"
			icon={<PackageCheck strokeWidth={1.75} />}
			linkLabel="Open ready list"
			title="Ready for pickup"
			tone="brand"
		>
			{rows.slice(0, 5).map((r) => (
				<TodayLine aside={formatDate(r.courtDate)} key={r.key}>
					{`${lastName(r.client)} · ${r.ticket.POT}`}
				</TodayLine>
			))}
		</TodayCard>
	);
}

/** Home block "Unsent disclosure requests" (REQ-DISC-15, BR-DISC-28): newest request first. */
export function UnsentRequestsToday() {
	const rows = useUnsentRows();
	const today = localDate();
	return (
		<TodayCard
			caption="not sent yet"
			count={rows.length}
			data-testid="card-disclosure-unsent"
			href="/disclosure/unsent"
			icon={<Send strokeWidth={1.75} />}
			linkLabel="Open unsent requests"
			title="Unsent disclosure requests"
			tone="warning"
		>
			{rows.slice(0, 5).map((r) => (
				<TodayLine
					aside={r.hasPdf ? `${ageDays(r.created, today)}d old` : "No PDF"}
					key={r.id}
				>
					{`${lastName(r.client)} · ${r.fileNumber}`}
				</TodayLine>
			))}
		</TodayCard>
	);
}

function ageDays(from: string, to: string): number {
	const t = (s: string) => {
		const [y = 0, m = 1, d = 1] = s.slice(0, 10).split("-").map(Number);
		return Date.UTC(y, m - 1, d);
	};
	return Math.max(0, Math.round((t(to) - t(from)) / 86_400_000));
}
