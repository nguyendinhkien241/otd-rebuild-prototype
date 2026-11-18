import { createEntityStore, useEntityStore } from "@/shared/lib/entity-store";
import { mockBillingCompanies } from "../mock";
import type { BillingCompany } from "../model/types";

const store = createEntityStore<BillingCompany>(mockBillingCompanies, "blc");

export const useBillingCompanies = () => useEntityStore(store);
export const getBillingCompany = store.get;
export const allBillingCompanies = store.all;
export const createBillingCompany = store.create;
export const updateBillingCompany = store.update;
export const removeBillingCompany = store.remove;
