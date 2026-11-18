import { createEntityStore, useEntityStore } from "@/shared/lib/entity-store";
import { mockDisclosurePdfTickets } from "../mock";
import type { DisclosurePdfTicket } from "../model/types";

const store = createEntityStore<DisclosurePdfTicket>(
	mockDisclosurePdfTickets,
	"dpk",
);

export const useDisclosurePdfTickets = () => useEntityStore(store);
export const getDisclosurePdfTicket = store.get;
export const allDisclosurePdfTickets = store.all;
export const createDisclosurePdfTicket = store.create;
export const updateDisclosurePdfTicket = store.update;
export const removeDisclosurePdfTicket = store.remove;
