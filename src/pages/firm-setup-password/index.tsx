"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { logAudit } from "@/entities/audit-entry";
import {
	DEMO_PASSWORD,
	type FieldIssue,
	rangeError,
	useFieldIssues,
} from "@/features/firm-setup-core";
import { msg } from "@/shared/lib/messages";
import { useSession } from "@/shared/lib/session";
import {
	FieldSpan,
	FormPage,
	FormSection,
	TextField,
	toast,
} from "@/shared/ui";

const MIN_PASSWORD = 12;

/** The signed-in user changes their own password (REQ-FIRM-15, ALT-1). Both roles. */
export default function FirmSetupPasswordPage() {
	const router = useRouter();
	const user = useSession();
	const [current, setCurrent] = useState("");
	const [next, setNext] = useState("");
	const [saving, setSaving] = useState(false);
	const issues = useFieldIssues();

	const submit = () => {
		const found: Record<string, FieldIssue> = {};
		const currentRef = {
			field: "input-password-current",
			label: "Current password",
		};
		const nextRef = { field: "input-password-new", label: "New password" };
		if (!current) found.current = currentRef;
		else if (current !== DEMO_PASSWORD)
			found.current = { ...currentRef, message: msg("MSG_FIRM_E18") };
		if (!next) found.next = nextRef;
		else if (next.length < MIN_PASSWORD)
			found.next = { ...nextRef, message: rangeError("New password", 7) };
		issues.replace(found);
		if (Object.keys(found).length || !user) return;
		setSaving(true);
		logAudit({
			entity: "User",
			recordId: user.id,
			action: "Updated",
			field: "Password",
			oldValue: "changed",
			newValue: "changed",
			userId: user.id,
		});
		toast.success("Password changed");
		router.back();
	};

	return (
		<FormPage
			errors={issues.summary}
			isPending={saving}
			onCancel={() => router.back()}
			onSubmit={submit}
			slug="firm-setup-password"
			submitLabel="Change password"
			title="Change Password"
		>
			<FormSection title="Password">
				<FieldSpan span={3}>
					<TextField
						autoComplete="current-password"
						data-testid="input-password-current"
						{...issues.props("current")}
						isRequired
						label="Current password"
						onChange={(v) => {
							setCurrent(v);
							issues.clear("current");
						}}
						type="password"
						value={current}
					/>
				</FieldSpan>
				<FieldSpan span={3}>
					<TextField
						autoComplete="new-password"
						data-testid="input-password-new"
						description="At least 12 characters."
						{...issues.props("next")}
						isRequired
						label="New password"
						onChange={(v) => {
							setNext(v);
							issues.clear("next");
						}}
						type="password"
						value={next}
					/>
				</FieldSpan>
			</FormSection>
		</FormPage>
	);
}
