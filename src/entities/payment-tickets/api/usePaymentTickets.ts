import { createEntityStore, useEntityStore } from "@/shared/lib/entity-store";
import { mockPaymentTickets } from "../mock";
import type { PaymentTickets } from "../model/types";

const store = createEntityStore<PaymentTickets>(mockPaymentTickets, "ptk");

export const usePaymentTickets = () => useEntityStore(store);
export const getPaymentTickets = store.get;
export const allPaymentTickets = store.all;
export const createPaymentTickets = store.create;
export const updatePaymentTickets = store.update;
export const removePaymentTickets = store.remove;
