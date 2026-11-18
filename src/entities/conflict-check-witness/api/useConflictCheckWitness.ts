import { createEntityStore, useEntityStore } from "@/shared/lib/entity-store";
import { mockConflictCheckWitnesses } from "../mock";
import type { ConflictCheckWitness } from "../model/types";

const store = createEntityStore<ConflictCheckWitness>(
	mockConflictCheckWitnesses,
	"ccw",
);

export const useConflictCheckWitnesses = () => useEntityStore(store);
export const getConflictCheckWitness = store.get;
export const allConflictCheckWitnesses = store.all;
export const createConflictCheckWitness = store.create;
export const updateConflictCheckWitness = store.update;
export const removeConflictCheckWitness = store.remove;
