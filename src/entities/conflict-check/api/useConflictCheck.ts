import { createEntityStore, useEntityStore } from "@/shared/lib/entity-store";
import { mockConflictChecks } from "../mock";
import type { ConflictCheck } from "../model/types";

const store = createEntityStore<ConflictCheck>(mockConflictChecks, "cfc");

export const useConflictChecks = () => useEntityStore(store);
export const getConflictCheck = store.get;
export const allConflictChecks = store.all;
export const createConflictCheck = store.create;
export const updateConflictCheck = store.update;
export const removeConflictCheck = store.remove;
