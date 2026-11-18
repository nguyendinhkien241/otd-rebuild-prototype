"use client";

import { useMemo } from "react";
import { useDispositions } from "@/entities/disposition";
import { useOffenseSections } from "@/entities/offense-section";
import { useOffenseWordings } from "@/entities/offense-wording";
import { type Ticket, TicketTicketPartLabels } from "@/entities/ticket";

/** Display text of a ticket's offence and disposition, for the ticket lists of the Case pages. */
export function useTicketLookups() {
	const sections = useOffenseSections();
	const wordings = useOffenseWordings();
	const dispositions = useDispositions();
	return useMemo(() => {
		const section = (id?: string) => sections.find((s) => s.id === id);
		return {
			partLabel: (t: Ticket) => TicketTicketPartLabels[t.TicketPart],
			sectionNumber: (t: Ticket) =>
				section(t.fkOffenseSectionID)?.SectionNumber ?? "",
			sectionShortForm: (t: Ticket) =>
				section(t.fkOffenseSectionID)?.ShortForm ?? "",
			wording: (t: Ticket) =>
				wordings.find((w) => w.id === t.fkOffenseWordingID)?.Description ?? "",
			/** "110 in 80 km/h" style detail, only for sections of the speeding group (BR-CASE-07). */
			speed: (t: Ticket) =>
				section(t.fkOffenseSectionID)?.FieldGroupCode === "speeding" &&
				t.SpeedingGoing
					? `${t.SpeedingGoing}${t.SpeedingInA ? ` in ${t.SpeedingInA}` : ""}`
					: "",
			disposition: (t: Ticket) =>
				dispositions.find((d) => d.id === t.Disposition)?.Description ?? "",
		};
	}, [sections, wordings, dispositions]);
}
