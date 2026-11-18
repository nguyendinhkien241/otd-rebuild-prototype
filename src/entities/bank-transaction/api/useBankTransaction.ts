import { createEntityStore, useEntityStore } from "@/shared/lib/entity-store";
import { mockBankTransactions } from "../mock";
import type { BankTransaction } from "../model/types";

const store = createEntityStore<BankTransaction>(mockBankTransactions, "btx");

export const useBankTransactions = () => useEntityStore(store);
export const getBankTransaction = store.get;
export const allBankTransactions = store.all;
export const createBankTransaction = store.create;
export const updateBankTransaction = store.update;
export const removeBankTransaction = store.remove;
