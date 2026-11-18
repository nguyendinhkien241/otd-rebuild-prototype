import { createEntityStore, useEntityStore } from "@/shared/lib/entity-store";
import { mockCosts } from "../mock";
import type { Cost } from "../model/types";

const store = createEntityStore<Cost>(mockCosts, "cos");

export const useCosts = () => useEntityStore(store);
export const getCost = store.get;
export const allCosts = store.all;
export const createCost = store.create;
export const updateCost = store.update;
export const removeCost = store.remove;
