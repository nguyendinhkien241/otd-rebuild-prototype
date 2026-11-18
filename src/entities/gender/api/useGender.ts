import { createEntityStore, useEntityStore } from "@/shared/lib/entity-store";
import { mockGenders } from "../mock";
import type { Gender } from "../model/types";

const store = createEntityStore<Gender>(mockGenders, "gnd");

export const useGenders = () => useEntityStore(store);
export const getGender = store.get;
export const allGenders = store.all;
export const createGender = store.create;
export const updateGender = store.update;
export const removeGender = store.remove;
