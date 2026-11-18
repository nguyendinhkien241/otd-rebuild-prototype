import { createEntityStore, useEntityStore } from "@/shared/lib/entity-store";
import { mockDepositTrustLines } from "../mock";
import type { DepositTrustLine } from "../model/types";

const store = createEntityStore<DepositTrustLine>(mockDepositTrustLines, "dtl");

export const useDepositTrustLines = () => useEntityStore(store);
export const getDepositTrustLine = store.get;
export const allDepositTrustLines = store.all;
export const createDepositTrustLine = store.create;
export const updateDepositTrustLine = store.update;
export const removeDepositTrustLine = store.remove;
