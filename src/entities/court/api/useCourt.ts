import { createEntityStore, useEntityStore } from "@/shared/lib/entity-store";
import { mockCourts } from "../mock";
import type { Court } from "../model/types";

const store = createEntityStore<Court>(mockCourts, "crt");

export const useCourts = () => useEntityStore(store);
export const getCourt = store.get;
export const allCourts = store.all;
export const createCourt = store.create;
export const updateCourt = store.update;
export const removeCourt = store.remove;
