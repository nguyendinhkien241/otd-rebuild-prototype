import type { SurchargeCalc } from "@/entities/surcharge-calc";

interface Range {
	LowerRange: number;
	UpperRange?: number;
}

/** BR-FIRM-20: two fine ranges overlap when they share any amount, a shared end point included.
 *  An empty upper range has no limit. */
export function overlaps(a: Range, b: Range): boolean {
	const aUpper = a.UpperRange ?? Number.POSITIVE_INFINITY;
	const bUpper = b.UpperRange ?? Number.POSITIVE_INFINITY;
	return a.LowerRange <= bUpper && b.LowerRange <= aUpper;
}

/** An active, not deleted tier other than `self` that overlaps `range`. */
export function overlappingTier(
	tiers: readonly SurchargeCalc[],
	range: Range,
	selfId?: string,
): SurchargeCalc | undefined {
	return tiers.find(
		(t) =>
			t.id !== selfId && t.ynIsActive && !t.ynDeleted && overlaps(t, range),
	);
}
