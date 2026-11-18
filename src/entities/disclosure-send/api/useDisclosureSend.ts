import { createEntityStore, useEntityStore } from "@/shared/lib/entity-store";
import { mockDisclosureSends } from "../mock";
import type { DisclosureSend } from "../model/types";

const store = createEntityStore<DisclosureSend>(mockDisclosureSends, "dsn");

export const useDisclosureSends = () => useEntityStore(store);
export const getDisclosureSend = store.get;
export const allDisclosureSends = store.all;
export const createDisclosureSend = store.create;
export const updateDisclosureSend = store.update;
export const removeDisclosureSend = store.remove;
