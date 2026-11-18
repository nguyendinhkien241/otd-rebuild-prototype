"use client";

import { useMemo } from "react";
import {
	type NumberSequence,
	NumberSequenceCodeLabels,
	useNumberSequences,
} from "@/entities/number-sequence";
import {
	AdminOnly,
	ConfigList,
	type ConfigRow,
} from "@/features/firm-setup-core";
import { useDialogParam } from "@/shared/lib/use-dialog-param";
import { type Column, Link } from "@/shared/ui";
import { NumberSequenceDialog } from "./ui/number-sequence-dialog";

interface SequenceRow extends ConfigRow {
	seq: NumberSequence;
}

/** "Next Number" of a sequence (BR-FIRM-14); empty until a start number is entered. */
function nextNumber(s: NumberSequence): number | undefined {
	if (s.LastIssuedNumber !== undefined) return s.LastIssuedNumber + 1;
	return s.StartNumber;
}

const num = (n: number | undefined) => (n === undefined ? "" : String(n));

/** Start numbers of the six number sequences (REQ-FIRM-07). */
export default function FirmSetupNumberSequencesPage() {
	return (
		<AdminOnly>
			<NumberSequencesList />
		</AdminOnly>
	);
}

function NumberSequencesList() {
	const sequences = useNumberSequences();
	const dialog = useDialogParam("firm-setup-number-sequence", {
		clear: ["id"],
	});
	const rows = useMemo<SequenceRow[]>(
		() =>
			sequences.map((s) => ({
				id: s.id,
				active: true,
				deleted: false,
				seq: s,
			})),
		[sequences],
	);

	const columns: Column<SequenceRow>[] = [
		{
			id: "sequence",
			name: "Sequence",
			isRowHeader: true,
			render: (r) => (
				<Link
					data-testid="firm-setup-number-sequences-link-name"
					onPress={() => dialog.openWith({ id: r.id })}
				>
					{NumberSequenceCodeLabels[r.seq.SequenceCode]}
				</Link>
			),
		},
		{
			id: "start",
			name: "Start Number",
			width: 144,
			align: "right",
			render: (r) => num(r.seq.StartNumber),
		},
		{
			id: "last",
			name: "Last Issued Number",
			width: 176,
			align: "right",
			render: (r) => num(r.seq.LastIssuedNumber),
		},
		{
			id: "next",
			name: "Next Number",
			width: 144,
			align: "right",
			render: (r) => num(nextNumber(r.seq)),
		},
	];

	return (
		<ConfigList<SequenceRow>
			columns={columns}
			historyEntity="NumberSequence"
			noun="number sequences"
			onOpen={(r) => dialog.openWith({ id: r.id })}
			rows={rows}
			slug="firm-setup-number-sequences"
			tabs={false}
			title="Number Sequences"
		>
			<NumberSequenceDialog />
		</ConfigList>
	);
}
