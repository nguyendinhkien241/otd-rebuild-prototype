import { createEntityStore, useEntityStore } from "@/shared/lib/entity-store";
import { mockAppealReliefs } from "../mock";
import type { AppealRelief } from "../model/types";

const store = createEntityStore<AppealRelief>(mockAppealReliefs, "apl");

export const useAppealReliefs = () => useEntityStore(store);
export const getAppealRelief = store.get;
export const allAppealReliefs = store.all;
export const createAppealRelief = store.create;
export const updateAppealRelief = store.update;
export const removeAppealRelief = store.remove;
