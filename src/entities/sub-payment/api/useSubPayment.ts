import { createEntityStore, useEntityStore } from "@/shared/lib/entity-store";
import { mockSubPayments } from "../mock";
import type { SubPayment } from "../model/types";

const store = createEntityStore<SubPayment>(mockSubPayments, "spy");

export const useSubPayments = () => useEntityStore(store);
export const getSubPayment = store.get;
export const allSubPayments = store.all;
export const createSubPayment = store.create;
export const updateSubPayment = store.update;
export const removeSubPayment = store.remove;
