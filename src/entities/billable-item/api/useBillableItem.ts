import { createEntityStore, useEntityStore } from "@/shared/lib/entity-store";
import { mockBillableItems } from "../mock";
import type { BillableItem } from "../model/types";

const store = createEntityStore<BillableItem>(mockBillableItems, "bli");

export const useBillableItems = () => useEntityStore(store);
export const getBillableItem = store.get;
export const allBillableItems = store.all;
export const createBillableItem = store.create;
export const updateBillableItem = store.update;
export const removeBillableItem = store.remove;
