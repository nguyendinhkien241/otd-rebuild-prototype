import { createEntityStore, useEntityStore } from "@/shared/lib/entity-store";
import { mockWitnesses } from "../mock";
import type { Witness } from "../model/types";

const store = createEntityStore<Witness>(mockWitnesses, "wit");

export const useWitnesses = () => useEntityStore(store);
export const getWitness = store.get;
export const allWitnesses = store.all;
export const createWitness = store.create;
export const updateWitness = store.update;
export const removeWitness = store.remove;
