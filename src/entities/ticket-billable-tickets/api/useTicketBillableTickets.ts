import { createEntityStore, useEntityStore } from "@/shared/lib/entity-store";
import { mockTicketBillableTickets } from "../mock";
import type { TicketBillableTickets } from "../model/types";

const store = createEntityStore<TicketBillableTickets>(
	mockTicketBillableTickets,
	"tbt",
);

export const useTicketBillableTickets = () => useEntityStore(store);
export const getTicketBillableTickets = store.get;
export const allTicketBillableTickets = store.all;
export const createTicketBillableTickets = store.create;
export const updateTicketBillableTickets = store.update;
export const removeTicketBillableTickets = store.remove;
