import { createEntityStore, useEntityStore } from "@/shared/lib/entity-store";
import { mockContactMethods } from "../mock";
import type { ContactMethod } from "../model/types";

const store = createEntityStore<ContactMethod>(mockContactMethods, "ctm");

export const useContactMethods = () => useEntityStore(store);
export const getContactMethod = store.get;
export const allContactMethods = store.all;
export const createContactMethod = store.create;
export const updateContactMethod = store.update;
export const removeContactMethod = store.remove;
