import { msg } from "@/shared/lib/messages";
import { toast } from "@/shared/ui";
import { getSnapShot } from "./useSnapShot";

/** Open the (fake) PDF of a SnapShot: a toast "Opened <ReportName>"; not found → MSG_GLOBAL_E14.
 *  The one way every module opens a stored document (invoice, receipt, voucher, deposit slip, reconciliation). */
export function openSnapshot(snapshotId: string | undefined): void {
	const snapshot = snapshotId ? getSnapShot(snapshotId) : undefined;
	if (!snapshot) {
		toast.error(msg("MSG_GLOBAL_E14"));
		return;
	}
	toast.info(`Opened ${snapshot.ReportName}`);
}
