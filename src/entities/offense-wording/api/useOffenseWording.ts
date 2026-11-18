import { createEntityStore, useEntityStore } from "@/shared/lib/entity-store";
import { mockOffenseWordings } from "../mock";
import type { OffenseWording } from "../model/types";

const store = createEntityStore<OffenseWording>(mockOffenseWordings, "owd");

export const useOffenseWordings = () => useEntityStore(store);
export const getOffenseWording = store.get;
export const allOffenseWordings = store.all;
export const createOffenseWording = store.create;
export const updateOffenseWording = store.update;
export const removeOffenseWording = store.remove;
