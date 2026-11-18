import { createEntityStore, useEntityStore } from "@/shared/lib/entity-store";
import { mockClientDocuments } from "../mock";
import type { ClientDocuments } from "../model/types";

const store = createEntityStore<ClientDocuments>(mockClientDocuments, "cdc");

export const useClientDocuments = () => useEntityStore(store);
export const getClientDocuments = store.get;
export const allClientDocuments = store.all;
export const createClientDocuments = store.create;
export const updateClientDocuments = store.update;
export const removeClientDocuments = store.remove;
