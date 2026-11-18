import { createEntityStore, useEntityStore } from "@/shared/lib/entity-store";
import { mockSnapShots } from "../mock";
import type { SnapShot } from "../model/types";

const store = createEntityStore<SnapShot>(mockSnapShots, "snp");

export const useSnapShots = () => useEntityStore(store);
export const getSnapShot = store.get;
export const allSnapShots = store.all;
export const createSnapShot = store.create;
export const updateSnapShot = store.update;
export const removeSnapShot = store.remove;
