import { createEntityStore, useEntityStore } from "@/shared/lib/entity-store";
import { mockClientTrustTransferTypes } from "../mock";
import type { ClientTrustTransferType } from "../model/types";

const store = createEntityStore<ClientTrustTransferType>(
	mockClientTrustTransferTypes,
	"ctr",
);

export const useClientTrustTransferTypes = () => useEntityStore(store);
export const getClientTrustTransferType = store.get;
export const allClientTrustTransferTypes = store.all;
export const createClientTrustTransferType = store.create;
export const updateClientTrustTransferType = store.update;
export const removeClientTrustTransferType = store.remove;
