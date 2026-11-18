import { createEntityStore, useEntityStore } from "@/shared/lib/entity-store";
import { mockLetterTemplates } from "../mock";
import type { LetterTemplate } from "../model/types";

const store = createEntityStore<LetterTemplate>(mockLetterTemplates, "ltp");

export const useLetterTemplates = () => useEntityStore(store);
export const getLetterTemplate = store.get;
export const allLetterTemplates = store.all;
export const createLetterTemplate = store.create;
export const updateLetterTemplate = store.update;
export const removeLetterTemplate = store.remove;
