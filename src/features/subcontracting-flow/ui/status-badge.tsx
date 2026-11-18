import { Badge, type BadgeTone } from "@/shared/ui";
import type { PaymentStatus } from "../model/derive";

const TONE: Record<PaymentStatus, BadgeTone> = {
	Unpaid: "warning",
	Paid: "open",
	Voided: "closed",
	"Deleted with ticket": "closed",
};

/** Status of a SubPayment (BR-SUB-01). */
export function PaymentStatusBadge({ status }: { status: PaymentStatus }) {
	return <Badge tone={TONE[status]}>{status}</Badge>;
}
