import { createEntityStore, useEntityStore } from "@/shared/lib/entity-store";
import { mockClientTrustTransactionTickets } from "../mock";
import type { ClientTrustTransactionTickets } from "../model/types";

const store = createEntityStore<ClientTrustTransactionTickets>(
	mockClientTrustTransactionTickets,
	"ctk",
);

export const useClientTrustTransactionTickets = () => useEntityStore(store);
export const getClientTrustTransactionTickets = store.get;
export const allClientTrustTransactionTickets = store.all;
export const createClientTrustTransactionTickets = store.create;
export const updateClientTrustTransactionTickets = store.update;
export const removeClientTrustTransactionTickets = store.remove;
