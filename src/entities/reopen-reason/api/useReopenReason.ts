import { createEntityStore, useEntityStore } from "@/shared/lib/entity-store";
import { mockReopenReasons } from "../mock";
import type { ReopenReason } from "../model/types";

const store = createEntityStore<ReopenReason>(mockReopenReasons, "rrs");

export const useReopenReasons = () => useEntityStore(store);
export const getReopenReason = store.get;
export const allReopenReasons = store.all;
export const createReopenReason = store.create;
export const updateReopenReason = store.update;
export const removeReopenReason = store.remove;
