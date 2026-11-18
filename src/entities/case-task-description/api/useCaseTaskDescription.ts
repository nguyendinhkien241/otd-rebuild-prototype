import { createEntityStore, useEntityStore } from "@/shared/lib/entity-store";
import { mockCaseTaskDescriptions } from "../mock";
import type { CaseTaskDescription } from "../model/types";

const store = createEntityStore<CaseTaskDescription>(
	mockCaseTaskDescriptions,
	"ctd",
);

export const useCaseTaskDescriptions = () => useEntityStore(store);
export const getCaseTaskDescription = store.get;
export const allCaseTaskDescriptions = store.all;
export const createCaseTaskDescription = store.create;
export const updateCaseTaskDescription = store.update;
export const removeCaseTaskDescription = store.remove;
