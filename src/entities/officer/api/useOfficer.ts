import { createEntityStore, useEntityStore } from "@/shared/lib/entity-store";
import { mockOfficers } from "../mock";
import type { Officer } from "../model/types";

const store = createEntityStore<Officer>(mockOfficers, "ofc");

export const useOfficers = () => useEntityStore(store);
export const getOfficer = store.get;
export const allOfficers = store.all;
export const createOfficer = store.create;
export const updateOfficer = store.update;
export const removeOfficer = store.remove;
