import { createEntityStore, useEntityStore } from "@/shared/lib/entity-store";
import { mockAppealGrounds } from "../mock";
import type { AppealGrounds } from "../model/types";

const store = createEntityStore<AppealGrounds>(mockAppealGrounds, "apg");

export const useAppealGrounds = () => useEntityStore(store);
export const getAppealGrounds = store.get;
export const allAppealGrounds = store.all;
export const createAppealGrounds = store.create;
export const updateAppealGrounds = store.update;
export const removeAppealGrounds = store.remove;
