import { createEntityStore, useEntityStore } from "@/shared/lib/entity-store";
import { mockClientTrustTransactionStatuses } from "../mock";
import type { ClientTrustTransactionStatus } from "../model/types";

const store = createEntityStore<ClientTrustTransactionStatus>(
	mockClientTrustTransactionStatuses,
	"cts",
);

export const useClientTrustTransactionStatuses = () => useEntityStore(store);
export const getClientTrustTransactionStatus = store.get;
export const allClientTrustTransactionStatuses = store.all;
export const createClientTrustTransactionStatus = store.create;
export const updateClientTrustTransactionStatus = store.update;
export const removeClientTrustTransactionStatus = store.remove;
