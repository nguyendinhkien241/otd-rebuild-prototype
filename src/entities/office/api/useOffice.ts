import { createEntityStore, useEntityStore } from "@/shared/lib/entity-store";
import { mockOffices } from "../mock";
import type { Office } from "../model/types";

const store = createEntityStore<Office>(mockOffices, "off");

export const useOffices = () => useEntityStore(store);
export const getOffice = store.get;
export const allOffices = store.all;
export const createOffice = store.create;
export const updateOffice = store.update;
export const removeOffice = store.remove;
