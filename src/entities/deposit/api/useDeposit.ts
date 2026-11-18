import { createEntityStore, useEntityStore } from "@/shared/lib/entity-store";
import { mockDeposits } from "../mock";
import type { Deposit } from "../model/types";

const store = createEntityStore<Deposit>(mockDeposits, "dep");

export const useDeposits = () => useEntityStore(store);
export const getDeposit = store.get;
export const allDeposits = store.all;
export const createDeposit = store.create;
export const updateDeposit = store.update;
export const removeDeposit = store.remove;
