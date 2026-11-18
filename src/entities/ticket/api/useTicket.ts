import { createEntityStore, useEntityStore } from "@/shared/lib/entity-store";
import { mockTickets } from "../mock";
import type { Ticket } from "../model/types";

const store = createEntityStore<Ticket>(mockTickets, "tkt");

export const useTickets = () => useEntityStore(store);
export const getTicket = store.get;
export const allTickets = store.all;
export const createTicket = store.create;
export const updateTicket = store.update;
export const removeTicket = store.remove;
