import { createEntityStore, useEntityStore } from "@/shared/lib/entity-store";
import { mockInterpreteurs } from "../mock";
import type { Interpreteur } from "../model/types";

const store = createEntityStore<Interpreteur>(mockInterpreteurs, "ipr");

export const useInterpreteurs = () => useEntityStore(store);
export const getInterpreteur = store.get;
export const allInterpreteurs = store.all;
export const createInterpreteur = store.create;
export const updateInterpreteur = store.update;
export const removeInterpreteur = store.remove;
