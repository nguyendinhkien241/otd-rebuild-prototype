import { useAdditionalDisclosureItems } from "@/entities/additional-disclosure-item";
import { useCases } from "@/entities/case";
import { useClients } from "@/entities/client";
import { useCourts } from "@/entities/court";
import { useDisclosures } from "@/entities/disclosure";
import { useDisclosurePdfs } from "@/entities/disclosure-pdf";
import { useDisclosurePdfTickets } from "@/entities/disclosure-pdf-ticket";
import { useDisclosureSends } from "@/entities/disclosure-send";
import { useDisclosureTickets } from "@/entities/disclosure-tickets";
import { useIcons } from "@/entities/icon";
import { useOffices } from "@/entities/office";
import { useOfficers } from "@/entities/officer";
import { useProgramSettings } from "@/entities/program-settings";
import { useTickets } from "@/entities/ticket";
import { useUsers } from "@/entities/user";
import type { DisclosureData } from "./derive";

/** Gathers every entity the disclosure rules read. */
export function useDisclosureData(): DisclosureData {
	const [settings] = useProgramSettings();
	return {
		disclosures: useDisclosures(),
		lines: useDisclosureTickets(),
		pdfs: useDisclosurePdfs(),
		pdfTickets: useDisclosurePdfTickets(),
		sends: useDisclosureSends(),
		items: useAdditionalDisclosureItems(),
		tickets: useTickets(),
		cases: useCases(),
		clients: useClients(),
		courts: useCourts(),
		icons: useIcons(),
		officers: useOfficers(),
		offices: useOffices(),
		users: useUsers(),
		settings,
	};
}
