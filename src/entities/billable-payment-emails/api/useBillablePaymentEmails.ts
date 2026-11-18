import { createEntityStore, useEntityStore } from "@/shared/lib/entity-store";
import { mockBillablePaymentEmails } from "../mock";
import type { BillablePaymentEmails } from "../model/types";

const store = createEntityStore<BillablePaymentEmails>(
	mockBillablePaymentEmails,
	"bpe",
);

export const useBillablePaymentEmails = () => useEntityStore(store);
export const getBillablePaymentEmails = store.get;
export const allBillablePaymentEmails = store.all;
export const createBillablePaymentEmails = store.create;
export const updateBillablePaymentEmails = store.update;
export const removeBillablePaymentEmails = store.remove;
