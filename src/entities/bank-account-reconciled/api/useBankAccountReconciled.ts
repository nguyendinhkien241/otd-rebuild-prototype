import { createEntityStore, useEntityStore } from "@/shared/lib/entity-store";
import { mockBankAccountReconcileds } from "../mock";
import type { BankAccountReconciled } from "../model/types";

const store = createEntityStore<BankAccountReconciled>(
	mockBankAccountReconcileds,
	"bar",
);

export const useBankAccountReconcileds = () => useEntityStore(store);
export const getBankAccountReconciled = store.get;
export const allBankAccountReconcileds = store.all;
export const createBankAccountReconciled = store.create;
export const updateBankAccountReconciled = store.update;
export const removeBankAccountReconciled = store.remove;
