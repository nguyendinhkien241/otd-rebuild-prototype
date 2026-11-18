import { createEntityStore, useEntityStore } from "@/shared/lib/entity-store";
import { mockFinancialReports } from "../mock";
import type { FinancialReport } from "../model/types";

const store = createEntityStore<FinancialReport>(mockFinancialReports, "fnr");

export const useFinancialReports = () => useEntityStore(store);
export const getFinancialReport = store.get;
export const allFinancialReports = store.all;
export const createFinancialReport = store.create;
export const updateFinancialReport = store.update;
export const removeFinancialReport = store.remove;
