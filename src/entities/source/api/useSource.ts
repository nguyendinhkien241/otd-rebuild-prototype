import { createEntityStore, useEntityStore } from "@/shared/lib/entity-store";
import { mockSources } from "../mock";
import type { Source } from "../model/types";

const store = createEntityStore<Source>(mockSources, "src");

export const useSources = () => useEntityStore(store);
export const getSource = store.get;
export const allSources = store.all;
export const createSource = store.create;
export const updateSource = store.update;
export const removeSource = store.remove;
