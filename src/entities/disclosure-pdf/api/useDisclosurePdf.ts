import { createEntityStore, useEntityStore } from "@/shared/lib/entity-store";
import { mockDisclosurePdfs } from "../mock";
import type { DisclosurePdf } from "../model/types";

const store = createEntityStore<DisclosurePdf>(mockDisclosurePdfs, "dpf");

export const useDisclosurePdfs = () => useEntityStore(store);
export const getDisclosurePdf = store.get;
export const allDisclosurePdfs = store.all;
export const createDisclosurePdf = store.create;
export const updateDisclosurePdf = store.update;
export const removeDisclosurePdf = store.remove;
