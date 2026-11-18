import { createEntityStore, useEntityStore } from "@/shared/lib/entity-store";
import { mockPaymentTypes } from "../mock";
import type { PaymentType } from "../model/types";

const store = createEntityStore<PaymentType>(mockPaymentTypes, "pty");

export const usePaymentTypes = () => useEntityStore(store);
export const getPaymentType = store.get;
export const allPaymentTypes = store.all;
export const createPaymentType = store.create;
export const updatePaymentType = store.update;
export const removePaymentType = store.remove;
