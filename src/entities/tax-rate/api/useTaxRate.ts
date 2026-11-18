import { createEntityStore, useEntityStore } from "@/shared/lib/entity-store";
import { mockTaxRates } from "../mock";
import type { TaxRate } from "../model/types";

const store = createEntityStore<TaxRate>(mockTaxRates, "tax");

export const useTaxRates = () => useEntityStore(store);
export const getTaxRate = store.get;
export const allTaxRates = store.all;
export const createTaxRate = store.create;
export const updateTaxRate = store.update;
export const removeTaxRate = store.remove;
