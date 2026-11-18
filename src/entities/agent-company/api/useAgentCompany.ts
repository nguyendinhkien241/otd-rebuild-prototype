import { createEntityStore, useEntityStore } from "@/shared/lib/entity-store";
import { mockAgentCompanies } from "../mock";
import type { AgentCompany } from "../model/types";

const store = createEntityStore<AgentCompany>(mockAgentCompanies, "agc");

export const useAgentCompanies = () => useEntityStore(store);
export const getAgentCompany = store.get;
export const allAgentCompanies = store.all;
export const createAgentCompany = store.create;
export const updateAgentCompany = store.update;
export const removeAgentCompany = store.remove;
