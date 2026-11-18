import { createEntityStore, useEntityStore } from "@/shared/lib/entity-store";
import { mockDisclosures } from "../mock";
import type { Disclosure } from "../model/types";

const store = createEntityStore<Disclosure>(mockDisclosures, "dsc");

export const useDisclosures = () => useEntityStore(store);
export const getDisclosure = store.get;
export const allDisclosures = store.all;
export const createDisclosure = store.create;
export const updateDisclosure = store.update;
export const removeDisclosure = store.remove;
