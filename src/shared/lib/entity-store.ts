import { useSyncExternalStore } from "react";

/**
 * In-memory store for the mock of one entity (demo only, not real logic).
 * Added or edited rows show at once wherever the hook is used and survive client navigation;
 * they are lost on a full reload.
 *
 * Use it in `src/entities/<x>/api/use<X>.ts`:
 *   const store = createEntityStore(mockCases, "case");
 *   export const getCase = store.get;
 *   export const createCase = store.create;
 *   export const useCases = () => useEntityStore(store);
 */
export interface EntityStore<T extends { id: string }> {
	subscribe: (listener: () => void) => () => void;
	all: () => T[];
	get: (id: string) => T | undefined;
	create: (input: Omit<T, "id">) => T;
	update: (id: string, patch: Partial<Omit<T, "id">>) => T | undefined;
	remove: (id: string) => void;
}

export function createEntityStore<T extends { id: string }>(
	seed: readonly T[],
	idPrefix: string,
): EntityStore<T> {
	let rows: T[] = [...seed];
	let seq = rows.reduce(
		(max, r) => Math.max(max, Number(r.id.split("-").pop()) || 0),
		0,
	);
	const listeners = new Set<() => void>();

	const emit = (next: T[]) => {
		rows = next;
		for (const l of listeners) l();
	};
	const subscribe = (listener: () => void) => {
		listeners.add(listener);
		return () => {
			listeners.delete(listener);
		};
	};
	const all = () => rows;
	const get = (id: string): T | undefined => rows.find((r) => r.id === id);
	const create = (input: Omit<T, "id">): T => {
		seq += 1;
		const row = {
			id: `${idPrefix}-${String(seq).padStart(4, "0")}`,
			...input,
		} as T;
		emit([...rows, row]);
		return row;
	};
	const update = (id: string, patch: Partial<Omit<T, "id">>): T | undefined => {
		let updated: T | undefined;
		emit(
			rows.map((r) => {
				if (r.id !== id) return r;
				updated = { ...r, ...patch };
				return updated;
			}),
		);
		return updated;
	};
	const remove = (id: string): void => emit(rows.filter((r) => r.id !== id));

	return { subscribe, all, get, create, update, remove };
}

/** Every row of the store, re-rendering on change; soft-deleted rows included (filter where used).
 *  Write through the store (`store.create/update/remove`). Client components only. */
export function useEntityStore<T extends { id: string }>(
	store: EntityStore<T>,
): T[] {
	return useSyncExternalStore(store.subscribe, store.all, store.all);
}
