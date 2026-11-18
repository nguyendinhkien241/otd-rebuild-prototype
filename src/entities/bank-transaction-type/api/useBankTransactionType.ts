import { createEntityStore, useEntityStore } from "@/shared/lib/entity-store";
import { mockBankTransactionTypes } from "../mock";
import type { BankTransactionType } from "../model/types";

const store = createEntityStore<BankTransactionType>(
	mockBankTransactionTypes,
	"btt",
);

export const useBankTransactionTypes = () => useEntityStore(store);
export const getBankTransactionType = store.get;
export const allBankTransactionTypes = store.all;
export const createBankTransactionType = store.create;
export const updateBankTransactionType = store.update;
export const removeBankTransactionType = store.remove;
