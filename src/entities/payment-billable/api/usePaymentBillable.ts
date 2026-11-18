import { createEntityStore, useEntityStore } from "@/shared/lib/entity-store";
import { mockPaymentBillables } from "../mock";
import type { PaymentBillable } from "../model/types";

const store = createEntityStore<PaymentBillable>(mockPaymentBillables, "pbl");

export const usePaymentBillables = () => useEntityStore(store);
export const getPaymentBillable = store.get;
export const allPaymentBillables = store.all;
export const createPaymentBillable = store.create;
export const updatePaymentBillable = store.update;
export const removePaymentBillable = store.remove;
