import { createEntityStore, useEntityStore } from "@/shared/lib/entity-store";
import { mockUsers } from "../mock";
import type { User } from "../model/types";

const store = createEntityStore<User>(mockUsers, "usr");

export const useUsers = () => useEntityStore(store);
export const getUser = store.get;
export const allUsers = store.all;
export const createUser = store.create;
export const updateUser = store.update;
export const removeUser = store.remove;
