import { createEntityStore, useEntityStore } from "@/shared/lib/entity-store";
import { mockClientTrustTransactions } from "../mock";
import type { ClientTrustTransaction } from "../model/types";

const store = createEntityStore<ClientTrustTransaction>(
	mockClientTrustTransactions,
	"ctt",
);

export const useClientTrustTransactions = () => useEntityStore(store);
export const getClientTrustTransaction = store.get;
export const allClientTrustTransactions = store.all;
export const createClientTrustTransaction = store.create;
export const updateClientTrustTransaction = store.update;
export const removeClientTrustTransaction = store.remove;
