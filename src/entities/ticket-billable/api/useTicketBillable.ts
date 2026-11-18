import { createEntityStore, useEntityStore } from "@/shared/lib/entity-store";
import { mockTicketBillables } from "../mock";
import type { TicketBillable } from "../model/types";

const store = createEntityStore<TicketBillable>(mockTicketBillables, "tbl");

export const useTicketBillables = () => useEntityStore(store);
export const getTicketBillable = store.get;
export const allTicketBillables = store.all;
export const createTicketBillable = store.create;
export const updateTicketBillable = store.update;
export const removeTicketBillable = store.remove;
