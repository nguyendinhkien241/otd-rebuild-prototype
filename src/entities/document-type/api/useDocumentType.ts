import { createEntityStore, useEntityStore } from "@/shared/lib/entity-store";
import { mockDocumentTypes } from "../mock";
import type { DocumentType } from "../model/types";

const store = createEntityStore<DocumentType>(mockDocumentTypes, "dct");

export const useDocumentTypes = () => useEntityStore(store);
export const getDocumentType = store.get;
export const allDocumentTypes = store.all;
export const createDocumentType = store.create;
export const updateDocumentType = store.update;
export const removeDocumentType = store.remove;
