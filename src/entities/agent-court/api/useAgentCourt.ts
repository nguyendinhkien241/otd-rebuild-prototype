import { createEntityStore, useEntityStore } from "@/shared/lib/entity-store";
import { mockAgentCourts } from "../mock";
import type { AgentCourt } from "../model/types";

const store = createEntityStore<AgentCourt>(mockAgentCourts, "acr");

export const useAgentCourts = () => useEntityStore(store);
export const getAgentCourt = store.get;
export const allAgentCourts = store.all;
export const createAgentCourt = store.create;
export const updateAgentCourt = store.update;
export const removeAgentCourt = store.remove;
