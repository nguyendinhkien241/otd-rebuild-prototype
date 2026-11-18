import { createEntityStore, useEntityStore } from "@/shared/lib/entity-store";
import { mockCaseTasks } from "../mock";
import type { CaseTask } from "../model/types";

const store = createEntityStore<CaseTask>(mockCaseTasks, "tsk");

export const useCaseTasks = () => useEntityStore(store);
export const getCaseTask = store.get;
export const allCaseTasks = store.all;
export const createCaseTask = store.create;
export const updateCaseTask = store.update;
export const removeCaseTask = store.remove;
