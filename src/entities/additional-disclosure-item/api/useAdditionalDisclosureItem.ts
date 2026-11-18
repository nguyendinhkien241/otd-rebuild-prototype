import { createEntityStore, useEntityStore } from "@/shared/lib/entity-store";
import { mockAdditionalDisclosureItems } from "../mock";
import type { AdditionalDisclosureItem } from "../model/types";

const store = createEntityStore<AdditionalDisclosureItem>(
	mockAdditionalDisclosureItems,
	"adi",
);

export const useAdditionalDisclosureItems = () => useEntityStore(store);
export const getAdditionalDisclosureItem = store.get;
export const allAdditionalDisclosureItems = store.all;
export const createAdditionalDisclosureItem = store.create;
export const updateAdditionalDisclosureItem = store.update;
export const removeAdditionalDisclosureItem = store.remove;
