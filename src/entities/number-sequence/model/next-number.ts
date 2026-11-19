import type { NumberSequence } from "./types";

/** "Next Number" of a sequence (BR-FIRM-14); empty until a start number is entered. */
export function nextSequenceNumber(s: NumberSequence): number | undefined {
	if (s.LastIssuedNumber !== undefined) return s.LastIssuedNumber + 1;
	return s.StartNumber;
}
