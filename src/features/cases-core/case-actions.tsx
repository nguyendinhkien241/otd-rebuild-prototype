"use client";

import { type ReactNode, useState } from "react";
import { logAudit } from "@/entities/audit-entry";
import { type Case, updateCase } from "@/entities/case";
import { issueNumber } from "@/entities/number-sequence";
import { createOfficer } from "@/entities/officer";
import { localDate } from "@/shared/lib/format";
import { msg } from "@/shared/lib/messages";
import { useSession } from "@/shared/lib/session";
import {
	ConfirmDialog,
	FieldSpan,
	FormDialog,
	FormSection,
	TextField,
	toast,
} from "@/shared/ui";

/** Close File / Reopen of a Case (BR-CASE-19): `request(case)` opens the confirmation; render `dialog` once in
 *  the page. The closed-file number is issued the first time only and kept on reopen. */
export function useCloseReopenCase(): {
	request: (kase: Case) => void;
	dialog: ReactNode;
} {
	const session = useSession();
	const [target, setTarget] = useState<Case | null>(null);
	const closing = target?.Status === "Open";

	const confirm = () => {
		if (!target) return;
		const userId = session?.id ?? "";
		if (closing) {
			let closedNumber = target.FileNumberClosed;
			if (closedNumber === undefined) {
				closedNumber = issueNumber("closed-file-number");
				if (closedNumber === undefined) {
					toast.error(msg("MSG_GLOBAL_E15"));
					return;
				}
			}
			updateCase(target.id, {
				Status: "Closed",
				DateClosed: localDate(),
				FileNumberClosed: closedNumber,
			});
			logAudit({
				entity: "Case",
				recordId: target.id,
				action: "Updated",
				field: "Status",
				oldValue: "Open",
				newValue: "Closed",
				userId,
			});
			toast.success("Case closed");
		} else {
			updateCase(target.id, { Status: "Open", DateClosed: undefined });
			logAudit({
				entity: "Case",
				recordId: target.id,
				action: "Updated",
				field: "Status",
				oldValue: "Closed",
				newValue: "Open",
				userId,
			});
			toast.success("Case reopened");
		}
	};

	return {
		request: setTarget,
		dialog: (
			<ConfirmDialog
				confirmLabel={closing ? "Close File" : "Reopen"}
				data-testid="dlg-cases-close-reopen"
				isOpen={target !== null}
				message={msg(closing ? "MSG_CASE_C08" : "MSG_CASE_C09")}
				onConfirm={confirm}
				onOpenChange={(open) => {
					if (!open) setTarget(null);
				}}
				title={closing ? "Close File" : "Reopen File"}
			/>
		),
	};
}

/** A badge number typed in "Charging Officer" that is not in the list (BR-CASE-33, MSG_CASE_C07): confirm, then a
 *  small form (Badge Number filled in, Last Name required). `request(text)` starts it; render `dialogs` outside any
 *  <form>; `onAdded(officerId)` selects the new officer. */
export function useAddOfficer(onAdded: (officerId: string) => void): {
	request: (text: string) => void;
	dialogs: ReactNode;
} {
	const [step, setStep] = useState<"idle" | "confirm" | "form">("idle");
	const [badge, setBadge] = useState("");
	const [lastName, setLastName] = useState("");
	const [firstName, setFirstName] = useState("");
	const [missing, setMissing] = useState(false);

	const reset = () => {
		setStep("idle");
		setMissing(false);
	};

	return {
		request: (text) => {
			setBadge(text);
			setLastName("");
			setFirstName("");
			setMissing(false);
			setStep("confirm");
		},
		dialogs: (
			<>
				<ConfirmDialog
					confirmLabel="Add officer"
					data-testid="dlg-cases-officer-confirm"
					isOpen={step === "confirm"}
					message={msg("MSG_CASE_C07")}
					onConfirm={() => setStep("form")}
					onOpenChange={(open) => {
						// the confirm button moves on to the form before the dialog closes itself
						if (!open) setStep((s) => (s === "confirm" ? "idle" : s));
					}}
					title={`Add Officer: Badge ${badge.trim()}`}
				/>
				<FormDialog
					errors={
						missing
							? [{ field: "input-cases-officer-last-name", label: "Last Name" }]
							: []
					}
					isOpen={step === "form"}
					onOpenChange={(open) => {
						if (!open) reset();
					}}
					onSubmit={() => {
						if (!lastName.trim()) {
							setMissing(true);
							return;
						}
						const officer = createOfficer({
							BadgeNumber: badge.trim(),
							LastName: lastName.trim(),
							FirstName: firstName.trim() || undefined,
							ynRetired: false,
							ynDeleted: false,
						});
						reset();
						toast.success("Officer saved");
						onAdded(officer.id);
					}}
					size="md"
					slug="cases-officer"
					submitLabel="Save"
					title={`Add Officer${badge.trim() ? `: Badge ${badge.trim()}` : ""}`}
				>
					<FormSection>
						<FieldSpan span={6}>
							<TextField
								data-testid="input-cases-officer-badge-number"
								label="Badge Number"
								onChange={setBadge}
								value={badge}
							/>
						</FieldSpan>
						<FieldSpan span={3}>
							<TextField
								data-testid="input-cases-officer-last-name"
								isInvalid={missing}
								isRequired
								label="Last Name"
								onChange={setLastName}
								value={lastName}
							/>
						</FieldSpan>
						<FieldSpan span={3}>
							<TextField
								data-testid="input-cases-officer-first-name"
								label="First Name"
								onChange={setFirstName}
								value={firstName}
							/>
						</FieldSpan>
					</FormSection>
				</FormDialog>
			</>
		),
	};
}
