import { createEntityStore, useEntityStore } from "@/shared/lib/entity-store";
import { mockReportHistories } from "../mock";
import type { ReportHistory } from "../model/types";

const store = createEntityStore<ReportHistory>(mockReportHistories, "rph");

export const useReportHistories = () => useEntityStore(store);
export const getReportHistory = store.get;
export const allReportHistories = store.all;
export const createReportHistory = store.create;
export const updateReportHistory = store.update;
export const removeReportHistory = store.remove;
