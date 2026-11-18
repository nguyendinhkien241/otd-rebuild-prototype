import { createEntityStore, useEntityStore } from "@/shared/lib/entity-store";
import { mockDepositTrusts } from "../mock";
import type { DepositTrust } from "../model/types";

const store = createEntityStore<DepositTrust>(mockDepositTrusts, "dpt");

export const useDepositTrusts = () => useEntityStore(store);
export const getDepositTrust = store.get;
export const allDepositTrusts = store.all;
export const createDepositTrust = store.create;
export const updateDepositTrust = store.update;
export const removeDepositTrust = store.remove;
