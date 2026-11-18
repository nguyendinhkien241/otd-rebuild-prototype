import { createEntityStore, useEntityStore } from "@/shared/lib/entity-store";
import { mockProgramSettings } from "../mock";
import type { ProgramSettings } from "../model/types";

const store = createEntityStore<ProgramSettings>(mockProgramSettings, "pgs");

export const useProgramSettings = () => useEntityStore(store);
export const getProgramSettings = store.get;
export const allProgramSettings = store.all;
export const createProgramSettings = store.create;
export const updateProgramSettings = store.update;
export const removeProgramSettings = store.remove;
