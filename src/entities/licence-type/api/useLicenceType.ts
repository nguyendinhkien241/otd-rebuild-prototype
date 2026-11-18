import { createEntityStore, useEntityStore } from "@/shared/lib/entity-store";
import { mockLicenceTypes } from "../mock";
import type { LicenceType } from "../model/types";

const store = createEntityStore<LicenceType>(mockLicenceTypes, "lct");

export const useLicenceTypes = () => useEntityStore(store);
export const getLicenceType = store.get;
export const allLicenceTypes = store.all;
export const createLicenceType = store.create;
export const updateLicenceType = store.update;
export const removeLicenceType = store.remove;
