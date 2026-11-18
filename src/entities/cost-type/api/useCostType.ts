import { createEntityStore, useEntityStore } from "@/shared/lib/entity-store";
import { mockCostTypes } from "../mock";
import type { CostType } from "../model/types";

const store = createEntityStore<CostType>(mockCostTypes, "cst");

export const useCostTypes = () => useEntityStore(store);
export const getCostType = store.get;
export const allCostTypes = store.all;
export const createCostType = store.create;
export const updateCostType = store.update;
export const removeCostType = store.remove;
