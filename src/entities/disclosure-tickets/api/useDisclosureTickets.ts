import { createEntityStore, useEntityStore } from "@/shared/lib/entity-store";
import { mockDisclosureTickets } from "../mock";
import type { DisclosureTickets } from "../model/types";

const store = createEntityStore<DisclosureTickets>(
	mockDisclosureTickets,
	"dkt",
);

export const useDisclosureTickets = () => useEntityStore(store);
export const getDisclosureTickets = store.get;
export const allDisclosureTickets = store.all;
export const createDisclosureTickets = store.create;
export const updateDisclosureTickets = store.update;
export const removeDisclosureTickets = store.remove;
