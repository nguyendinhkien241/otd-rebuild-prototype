import { createEntityStore, useEntityStore } from "@/shared/lib/entity-store";
import { mockInvoices } from "../mock";
import type { Invoice } from "../model/types";

const store = createEntityStore<Invoice>(mockInvoices, "inv");

export const useInvoices = () => useEntityStore(store);
export const getInvoice = store.get;
export const allInvoices = store.all;
export const createInvoice = store.create;
export const updateInvoice = store.update;
export const removeInvoice = store.remove;
