import { createEntityStore, useEntityStore } from "@/shared/lib/entity-store";
import { mockBankTypes } from "../mock";
import type { BankType } from "../model/types";

const store = createEntityStore<BankType>(mockBankTypes, "bkt");

export const useBankTypes = () => useEntityStore(store);
export const getBankType = store.get;
export const allBankTypes = store.all;
export const createBankType = store.create;
export const updateBankType = store.update;
export const removeBankType = store.remove;
