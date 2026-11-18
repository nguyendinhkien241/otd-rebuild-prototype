import { createEntityStore, useEntityStore } from "@/shared/lib/entity-store";
import { mockCourtHistories } from "../mock";
import type { CourtHistory } from "../model/types";

const store = createEntityStore<CourtHistory>(mockCourtHistories, "crh");

export const useCourtHistories = () => useEntityStore(store);
export const getCourtHistory = store.get;
export const allCourtHistories = store.all;
export const createCourtHistory = store.create;
export const updateCourtHistory = store.update;
export const removeCourtHistory = store.remove;
