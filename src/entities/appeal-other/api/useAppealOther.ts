import { createEntityStore, useEntityStore } from "@/shared/lib/entity-store";
import { mockAppealOthers } from "../mock";
import type { AppealOther } from "../model/types";

const store = createEntityStore<AppealOther>(mockAppealOthers, "apo");

export const useAppealOthers = () => useEntityStore(store);
export const getAppealOther = store.get;
export const allAppealOthers = store.all;
export const createAppealOther = store.create;
export const updateAppealOther = store.update;
export const removeAppealOther = store.remove;
