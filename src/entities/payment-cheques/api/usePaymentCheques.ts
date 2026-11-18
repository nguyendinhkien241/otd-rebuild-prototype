import { createEntityStore, useEntityStore } from "@/shared/lib/entity-store";
import { mockPaymentCheques } from "../mock";
import type { PaymentCheques } from "../model/types";

const store = createEntityStore<PaymentCheques>(mockPaymentCheques, "pch");

export const usePaymentCheques = () => useEntityStore(store);
export const getPaymentCheques = store.get;
export const allPaymentCheques = store.all;
export const createPaymentCheques = store.create;
export const updatePaymentCheques = store.update;
export const removePaymentCheques = store.remove;
