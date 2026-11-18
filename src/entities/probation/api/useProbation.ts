import { createEntityStore, useEntityStore } from "@/shared/lib/entity-store";
import { mockProbations } from "../mock";
import type { Probation } from "../model/types";

const store = createEntityStore<Probation>(mockProbations, "prb");

export const useProbations = () => useEntityStore(store);
export const getProbation = store.get;
export const allProbations = store.all;
export const createProbation = store.create;
export const updateProbation = store.update;
export const removeProbation = store.remove;
