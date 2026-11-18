import { createEntityStore, useEntityStore } from "@/shared/lib/entity-store";
import { mockCourtNotes } from "../mock";
import type { CourtNote } from "../model/types";

const store = createEntityStore<CourtNote>(mockCourtNotes, "cnt");

export const useCourtNotes = () => useEntityStore(store);
export const getCourtNote = store.get;
export const allCourtNotes = store.all;
export const createCourtNote = store.create;
export const updateCourtNote = store.update;
export const removeCourtNote = store.remove;
