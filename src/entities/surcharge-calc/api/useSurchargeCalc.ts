import { createEntityStore, useEntityStore } from "@/shared/lib/entity-store";
import { mockSurchargeCalcs } from "../mock";
import type { SurchargeCalc } from "../model/types";

const store = createEntityStore<SurchargeCalc>(mockSurchargeCalcs, "scc");

export const useSurchargeCalcs = () => useEntityStore(store);
export const getSurchargeCalc = store.get;
export const allSurchargeCalcs = store.all;
export const createSurchargeCalc = store.create;
export const updateSurchargeCalc = store.update;
export const removeSurchargeCalc = store.remove;
