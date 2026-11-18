import { createEntityStore, useEntityStore } from "@/shared/lib/entity-store";
import { mockAgents } from "../mock";
import type { Agent } from "../model/types";

const store = createEntityStore<Agent>(mockAgents, "agt");

export const useAgents = () => useEntityStore(store);
export const getAgent = store.get;
export const allAgents = store.all;
export const createAgent = store.create;
export const updateAgent = store.update;
export const removeAgent = store.remove;
