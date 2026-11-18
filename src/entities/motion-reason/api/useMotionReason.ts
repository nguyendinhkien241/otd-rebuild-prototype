import { createEntityStore, useEntityStore } from "@/shared/lib/entity-store";
import { mockMotionReasons } from "../mock";
import type { MotionReason } from "../model/types";

const store = createEntityStore<MotionReason>(mockMotionReasons, "mtr");

export const useMotionReasons = () => useEntityStore(store);
export const getMotionReason = store.get;
export const allMotionReasons = store.all;
export const createMotionReason = store.create;
export const updateMotionReason = store.update;
export const removeMotionReason = store.remove;
