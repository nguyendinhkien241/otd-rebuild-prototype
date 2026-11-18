import { createEntityStore, useEntityStore } from "@/shared/lib/entity-store";
import { mockBankAccounts } from "../mock";
import type { BankAccount } from "../model/types";

const store = createEntityStore<BankAccount>(mockBankAccounts, "bka");

export const useBankAccounts = () => useEntityStore(store);
export const getBankAccount = store.get;
export const allBankAccounts = store.all;
export const createBankAccount = store.create;
export const updateBankAccount = store.update;
export const removeBankAccount = store.remove;
