import { createEntityStore, useEntityStore } from "@/shared/lib/entity-store";
import { mockDispositions } from "../mock";
import type { Disposition } from "../model/types";

const store = createEntityStore<Disposition>(mockDispositions, "dsp");

export const useDispositions = () => useEntityStore(store);
export const getDisposition = store.get;
export const allDispositions = store.all;
export const createDisposition = store.create;
export const updateDisposition = store.update;
export const removeDisposition = store.remove;
