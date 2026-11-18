import { createEntityStore, useEntityStore } from "@/shared/lib/entity-store";
import { mockAutoBillings } from "../mock";
import type { AutoBilling } from "../model/types";

const store = createEntityStore<AutoBilling>(mockAutoBillings, "abl");

export const useAutoBillings = () => useEntityStore(store);
export const getAutoBilling = store.get;
export const allAutoBillings = store.all;
export const createAutoBilling = store.create;
export const updateAutoBilling = store.update;
export const removeAutoBilling = store.remove;
