import { createEntityStore, useEntityStore } from "@/shared/lib/entity-store";
import { mockNumberSequences } from "../mock";
import type { NumberSequence, NumberSequenceCode } from "../model/types";

const store = createEntityStore<NumberSequence>(mockNumberSequences, "nsq");

export const useNumberSequences = () => useEntityStore(store);
export const getNumberSequence = store.get;
export const allNumberSequences = store.all;
export const createNumberSequence = store.create;
export const updateNumberSequence = store.update;
export const removeNumberSequence = store.remove;

/**
 * Issues the next number of a sequence (BR-FIRM-14): StartNumber when nothing was
 * issued yet, otherwise LastIssuedNumber + 1. Returns `undefined` when the sequence
 * has no StartNumber (the caller shows MSG_GLOBAL_E15).
 */
export function issueNumber(code: NumberSequenceCode): number | undefined {
	const seq = store.all().find((s) => s.SequenceCode === code);
	if (!seq || seq.StartNumber === undefined) return undefined;
	const next =
		seq.LastIssuedNumber === undefined
			? seq.StartNumber
			: seq.LastIssuedNumber + 1;
	store.update(seq.id, { LastIssuedNumber: next });
	return next;
}
