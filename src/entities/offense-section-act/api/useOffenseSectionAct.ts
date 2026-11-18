import { createEntityStore, useEntityStore } from "@/shared/lib/entity-store";
import { mockOffenseSectionActs } from "../mock";
import type { OffenseSectionAct } from "../model/types";

const store = createEntityStore<OffenseSectionAct>(
	mockOffenseSectionActs,
	"osa",
);

export const useOffenseSectionActs = () => useEntityStore(store);
export const getOffenseSectionAct = store.get;
export const allOffenseSectionActs = store.all;
export const createOffenseSectionAct = store.create;
export const updateOffenseSectionAct = store.update;
export const removeOffenseSectionAct = store.remove;
