import { createEntityStore, useEntityStore } from "@/shared/lib/entity-store";
import { mockSavedLetters } from "../mock";
import type { SavedLetter } from "../model/types";

const store = createEntityStore<SavedLetter>(mockSavedLetters, "slt");

export const useSavedLetters = () => useEntityStore(store);
export const getSavedLetter = store.get;
export const allSavedLetters = store.all;
export const createSavedLetter = store.create;
export const updateSavedLetter = store.update;
export const removeSavedLetter = store.remove;
