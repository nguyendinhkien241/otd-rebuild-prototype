import { createEntityStore, useEntityStore } from "@/shared/lib/entity-store";
import { mockPayments } from "../mock";
import type { Payment } from "../model/types";

const store = createEntityStore<Payment>(mockPayments, "pay");

export const usePayments = () => useEntityStore(store);
export const getPayment = store.get;
export const allPayments = store.all;
export const createPayment = store.create;
export const updatePayment = store.update;
export const removePayment = store.remove;
