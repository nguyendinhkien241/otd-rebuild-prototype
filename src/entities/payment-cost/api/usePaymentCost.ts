import { createEntityStore, useEntityStore } from "@/shared/lib/entity-store";
import { mockPaymentCosts } from "../mock";
import type { PaymentCost } from "../model/types";

const store = createEntityStore<PaymentCost>(mockPaymentCosts, "pco");

export const usePaymentCosts = () => useEntityStore(store);
export const getPaymentCost = store.get;
export const allPaymentCosts = store.all;
export const createPaymentCost = store.create;
export const updatePaymentCost = store.update;
export const removePaymentCost = store.remove;
