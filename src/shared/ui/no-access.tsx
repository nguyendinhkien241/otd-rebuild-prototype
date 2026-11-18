"use client";

import { useRouter } from "next/navigation";
import { Button } from "./button";
import { EmptyState } from "./empty-state";

export interface NoAccessProps {
	/** First page of the module the user may open (e.g. "/billing", "/" for Today). */
	backHref: string;
	/** "Back to <page>" (e.g. "Back to Billing", "Back to Today"). */
	backLabel: string;
}

/** Page only for another role, opened by URL (DESIGN.md §5 "Quyền"): one sentence and one way back.
 *  Put it under the page's PageHeader (title only). Test ids `no-access`, `no-access-btn-back`.
 *  Firm Setup is the exception: it redirects to /firm-setup/catalogs (R18). */
export function NoAccess({ backHref, backLabel }: NoAccessProps) {
	const router = useRouter();
	return (
		<EmptyState
			action={
				<Button
					data-testid="no-access-btn-back"
					onPress={() => router.push(backHref)}
					variant="secondary"
				>
					{backLabel}
				</Button>
			}
			data-testid="no-access"
			title="You do not have access to this page."
		/>
	);
}
