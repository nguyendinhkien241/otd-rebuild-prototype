import { createEntityStore, useEntityStore } from "@/shared/lib/entity-store";
import { mockAgentStatuses } from "../mock";
import type { AgentStatus } from "../model/types";

const store = createEntityStore<AgentStatus>(mockAgentStatuses, "ast");

export const useAgentStatuses = () => useEntityStore(store);
export const getAgentStatus = store.get;
export const allAgentStatuses = store.all;
export const createAgentStatus = store.create;
export const updateAgentStatus = store.update;
export const removeAgentStatus = store.remove;
