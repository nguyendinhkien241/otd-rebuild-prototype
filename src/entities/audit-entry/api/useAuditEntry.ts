import { createEntityStore, useEntityStore } from "@/shared/lib/entity-store";
import { mockAuditEntries } from "../mock";
import type { AuditEntry } from "../model/types";

const store = createEntityStore<AuditEntry>(mockAuditEntries, "aud");

export const useAuditEntries = () => useEntityStore(store);
export const getAuditEntry = store.get;
export const allAuditEntries = store.all;
export const createAuditEntry = store.create;
export const updateAuditEntry = store.update;
export const removeAuditEntry = store.remove;
