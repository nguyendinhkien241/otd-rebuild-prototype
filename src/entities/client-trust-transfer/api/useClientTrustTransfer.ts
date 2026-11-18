import { createEntityStore, useEntityStore } from "@/shared/lib/entity-store";
import { mockClientTrustTransfers } from "../mock";
import type { ClientTrustTransfer } from "../model/types";

const store = createEntityStore<ClientTrustTransfer>(
	mockClientTrustTransfers,
	"ctf",
);

export const useClientTrustTransfers = () => useEntityStore(store);
export const getClientTrustTransfer = store.get;
export const allClientTrustTransfers = store.all;
export const createClientTrustTransfer = store.create;
export const updateClientTrustTransfer = store.update;
export const removeClientTrustTransfer = store.remove;
