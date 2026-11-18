import { createEntityStore, useEntityStore } from "@/shared/lib/entity-store";
import { mockOffenseSections } from "../mock";
import type { OffenseSection } from "../model/types";

const store = createEntityStore<OffenseSection>(mockOffenseSections, "osc");

export const useOffenseSections = () => useEntityStore(store);
export const getOffenseSection = store.get;
export const allOffenseSections = store.all;
export const createOffenseSection = store.create;
export const updateOffenseSection = store.update;
export const removeOffenseSection = store.remove;
