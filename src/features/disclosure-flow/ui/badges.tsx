import { Badge, type BadgeTone } from "@/shared/ui";
import type { DisclosureState, RequestStatus } from "../model/derive";

const REQUEST_TONE: Record<RequestStatus, BadgeTone> = {
	Unsent: "warning",
	Sent: "open",
	Cancelled: "closed",
};

const STATE_TONE: Record<DisclosureState, BadgeTone> = {
	Awaiting: "warning",
	"Ready for Pickup": "open",
	Received: "open",
	Reviewed: "closed",
};

/** POTs of a request in Geist Mono, "A, B": a POT never breaks across two lines. */
export function PotList({ pots }: { pots: string }) {
	return (
		<span className="font-mono tabular-nums">
			{pots.split(", ").map((p, i) => (
				<span key={p}>
					{i > 0 ? ", " : ""}
					<span className="whitespace-nowrap">{p}</span>
				</span>
			))}
		</span>
	);
}

/** SCR-DISC-09 status of a request. */
export function RequestStatusBadge({
	status,
	...rest
}: {
	status: RequestStatus;
	"data-testid"?: string;
}) {
	return (
		<Badge data-testid={rest["data-testid"]} tone={REQUEST_TONE[status]}>
			{status}
		</Badge>
	);
}

/** BR-DISC-16 state of a ticket or an Additional line; no request date shows nothing. */
export function DisclosureStateBadge({
	state,
	...rest
}: {
	state: DisclosureState | null;
	"data-testid"?: string;
}) {
	if (!state) return <span />;
	return (
		<Badge data-testid={rest["data-testid"]} tone={STATE_TONE[state]}>
			{state}
		</Badge>
	);
}
