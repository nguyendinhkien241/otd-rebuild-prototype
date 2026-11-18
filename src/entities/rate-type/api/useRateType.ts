import { createEntityStore, useEntityStore } from "@/shared/lib/entity-store";
import { mockRateTypes } from "../mock";
import type { RateType } from "../model/types";

const store = createEntityStore<RateType>(mockRateTypes, "rty");

export const useRateTypes = () => useEntityStore(store);
export const getRateType = store.get;
export const allRateTypes = store.all;
export const createRateType = store.create;
export const updateRateType = store.update;
export const removeRateType = store.remove;
