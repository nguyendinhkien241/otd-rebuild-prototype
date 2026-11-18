import { createEntityStore, useEntityStore } from "@/shared/lib/entity-store";
import { mockInitialTasks } from "../mock";
import type { InitialTasks } from "../model/types";

const store = createEntityStore<InitialTasks>(mockInitialTasks, "itk");

export const useInitialTasks = () => useEntityStore(store);
export const getInitialTasks = store.get;
export const allInitialTasks = store.all;
export const createInitialTasks = store.create;
export const updateInitialTasks = store.update;
export const removeInitialTasks = store.remove;
