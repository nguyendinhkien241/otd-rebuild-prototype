import { createEntityStore, useEntityStore } from "@/shared/lib/entity-store";
import { mockDepositLines } from "../mock";
import type { DepositLine } from "../model/types";

const store = createEntityStore<DepositLine>(mockDepositLines, "dpl");

export const useDepositLines = () => useEntityStore(store);
export const getDepositLine = store.get;
export const allDepositLines = store.all;
export const createDepositLine = store.create;
export const updateDepositLine = store.update;
export const removeDepositLine = store.remove;
