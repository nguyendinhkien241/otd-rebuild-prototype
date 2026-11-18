"use client";

import { useSearchParams } from "next/navigation";
import { useState } from "react";
import {
	getNumberSequence,
	NumberSequenceCodeLabels,
	updateNumberSequence,
	useNumberSequences,
} from "@/entities/number-sequence";
import {
	auditChanges,
	ConfigDialog,
	type FieldIssue,
	rangeError,
	useFieldIssues,
} from "@/features/firm-setup-core";
import { msg } from "@/shared/lib/messages";
import { useSession } from "@/shared/lib/session";
import { useDialogParam } from "@/shared/lib/use-dialog-param";
import {
	FieldSpan,
	FormSection,
	NumberField,
	ReadOnlyField,
	toast,
} from "@/shared/ui";

const SLUG = "firm-setup-number-sequence";
const FIRST = "nsq-0001";

/** Enter or change the start number of a sequence that has not issued a number yet (REQ-FIRM-07). */
export function NumberSequenceDialog() {
	const dialog = useDialogParam(SLUG, { clear: ["id"] });
	const id = useSearchParams()?.get("id") ?? FIRST;
	if (!dialog.isOpen) return null;
	return (
		<SequenceForm
			close={dialog.close}
			key={id}
			onOpenChange={dialog.onOpenChange}
			sequenceId={id}
		/>
	);
}

function SequenceForm({
	sequenceId,
	close,
	onOpenChange,
}: {
	sequenceId: string;
	close: () => void;
	onOpenChange: (open: boolean) => void;
}) {
	const userId = useSession()?.id ?? "";
	useNumberSequences();
	const existing = getNumberSequence(sequenceId);
	const [start, setStart] = useState<number>(
		existing?.StartNumber ?? Number.NaN,
	);
	const [saving, setSaving] = useState(false);
	const issues = useFieldIssues();
	if (!existing) return null;
	// BR-FIRM-13: after the first number is issued the start number is fixed
	const locked = existing.LastIssuedNumber !== undefined;

	const submit = () => {
		if (locked) {
			close();
			return;
		}
		const found: Record<string, FieldIssue> = {};
		if (!Number.isNaN(start) && (!Number.isInteger(start) || start < 1))
			found.start = {
				field: "input-number-sequence-start",
				label: "Start Number",
				message: rangeError("Start Number", 6),
			};
		issues.replace(found);
		if (Object.keys(found).length) return;
		setSaving(true);
		const value = Number.isNaN(start) ? undefined : start;
		updateNumberSequence(existing.id, { StartNumber: value });
		auditChanges("NumberSequence", existing.id, userId, [
			["Start Number", existing.StartNumber, value],
		]);
		toast.success("Start number saved");
		close();
	};

	return (
		<ConfigDialog
			errors={issues.summary}
			isPending={saving}
			onOpenChange={onOpenChange}
			onSubmit={submit}
			requiredNote={false}
			size="md"
			slug={SLUG}
			title={`Edit Number Sequence: ${NumberSequenceCodeLabels[existing.SequenceCode]}`}
		>
			<FormSection>
				<FieldSpan span={6}>
					<ReadOnlyField label="Sequence">
						{NumberSequenceCodeLabels[existing.SequenceCode]}
					</ReadOnlyField>
				</FieldSpan>
				<FieldSpan span={3}>
					<ReadOnlyField label="Last Issued Number">
						{existing.LastIssuedNumber ?? "None issued yet"}
					</ReadOnlyField>
				</FieldSpan>
				<FieldSpan span={3}>
					<NumberField
						data-testid="input-number-sequence-start"
						description={locked ? msg("MSG_FIRM_E08") : undefined}
						{...issues.props("start")}
						formatOptions={{ useGrouping: false, maximumFractionDigits: 0 }}
						isDisabled={locked}
						label="Start Number"
						onChange={(v) => {
							setStart(v);
							issues.clear("start");
						}}
						value={start}
					/>
				</FieldSpan>
			</FormSection>
		</ConfigDialog>
	);
}
