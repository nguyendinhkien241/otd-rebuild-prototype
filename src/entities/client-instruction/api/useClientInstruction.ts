import { createEntityStore, useEntityStore } from "@/shared/lib/entity-store";
import { mockClientInstructions } from "../mock";
import type { ClientInstruction } from "../model/types";

const store = createEntityStore<ClientInstruction>(
	mockClientInstructions,
	"cin",
);

export const useClientInstructions = () => useEntityStore(store);
export const getClientInstruction = store.get;
export const allClientInstructions = store.all;
export const createClientInstruction = store.create;
export const updateClientInstruction = store.update;
export const removeClientInstruction = store.remove;
