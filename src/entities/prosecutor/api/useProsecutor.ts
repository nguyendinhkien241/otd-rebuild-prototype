import { createEntityStore, useEntityStore } from "@/shared/lib/entity-store";
import { mockProsecutors } from "../mock";
import type { Prosecutor } from "../model/types";

const store = createEntityStore<Prosecutor>(mockProsecutors, "psc");

export const useProsecutors = () => useEntityStore(store);
export const getProsecutor = store.get;
export const allProsecutors = store.all;
export const createProsecutor = store.create;
export const updateProsecutor = store.update;
export const removeProsecutor = store.remove;
