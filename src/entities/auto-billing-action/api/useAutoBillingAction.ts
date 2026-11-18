import { createEntityStore, useEntityStore } from "@/shared/lib/entity-store";
import { mockAutoBillingActions } from "../mock";
import type { AutoBillingAction } from "../model/types";

const store = createEntityStore<AutoBillingAction>(
	mockAutoBillingActions,
	"aba",
);

export const useAutoBillingActions = () => useEntityStore(store);
export const getAutoBillingAction = store.get;
export const allAutoBillingActions = store.all;
export const createAutoBillingAction = store.create;
export const updateAutoBillingAction = store.update;
export const removeAutoBillingAction = store.remove;
