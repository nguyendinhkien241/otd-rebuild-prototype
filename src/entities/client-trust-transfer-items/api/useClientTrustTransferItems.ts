import { createEntityStore, useEntityStore } from "@/shared/lib/entity-store";
import { mockClientTrustTransferItems } from "../mock";
import type { ClientTrustTransferItems } from "../model/types";

const store = createEntityStore<ClientTrustTransferItems>(
	mockClientTrustTransferItems,
	"cti",
);

export const useClientTrustTransferItems = () => useEntityStore(store);
export const getClientTrustTransferItems = store.get;
export const allClientTrustTransferItems = store.all;
export const createClientTrustTransferItems = store.create;
export const updateClientTrustTransferItems = store.update;
export const removeClientTrustTransferItems = store.remove;
