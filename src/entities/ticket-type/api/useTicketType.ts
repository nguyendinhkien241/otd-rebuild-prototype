import { createEntityStore, useEntityStore } from "@/shared/lib/entity-store";
import { mockTicketTypes } from "../mock";
import type { TicketType } from "../model/types";

const store = createEntityStore<TicketType>(mockTicketTypes, "tty");

export const useTicketTypes = () => useEntityStore(store);
export const getTicketType = store.get;
export const allTicketTypes = store.all;
export const createTicketType = store.create;
export const updateTicketType = store.update;
export const removeTicketType = store.remove;
