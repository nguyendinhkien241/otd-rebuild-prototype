import { createEntityStore, useEntityStore } from "@/shared/lib/entity-store";
import { mockClients } from "../mock";
import type { Client } from "../model/types";

const store = createEntityStore<Client>(mockClients, "cli");

export const useClients = () => useEntityStore(store);
export const getClient = store.get;
export const allClients = store.all;
export const createClient = store.create;
export const updateClient = store.update;
export const removeClient = store.remove;
