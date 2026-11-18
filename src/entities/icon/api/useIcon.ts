import { createEntityStore, useEntityStore } from "@/shared/lib/entity-store";
import { mockIcons } from "../mock";
import type { Icon } from "../model/types";

const store = createEntityStore<Icon>(mockIcons, "icn");

export const useIcons = () => useEntityStore(store);
export const getIcon = store.get;
export const allIcons = store.all;
export const createIcon = store.create;
export const updateIcon = store.update;
export const removeIcon = store.remove;
