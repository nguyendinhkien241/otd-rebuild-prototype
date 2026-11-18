import { createEntityStore, useEntityStore } from "@/shared/lib/entity-store";
import { mockCases } from "../mock";
import type { Case } from "../model/types";

const store = createEntityStore<Case>(mockCases, "case");

export const useCases = () => useEntityStore(store);
export const getCase = store.get;
export const allCases = store.all;
export const createCase = store.create;
export const updateCase = store.update;
export const removeCase = store.remove;
