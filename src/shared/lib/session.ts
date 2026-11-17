"use client";

import { useSyncExternalStore } from "react";

export type Role = "ROLE-ADMIN" | "ROLE-STAFF";

export type SessionUser = {
	id: string;
	name: string;
	role: Role;
	email: string;
};

/** Role names shown in the interface (user menu). */
export const ROLE_LABEL: Record<Role, string> = {
	"ROLE-ADMIN": "Admin",
	"ROLE-STAFF": "Staff",
};

/** Signed in by default as an ADMIN, so a fresh browser (and `check`) sees a signed-in app.
 *  Values mirror the first ADMIN of the user mock (shared cannot import entities). */
const DEFAULT_USER: SessionUser = {
	id: "usr-0001",
	name: "Paolo Ricci",
	role: "ROLE-ADMIN",
	email: "paolo.ricci@otd.example",
};

/** sessionStorage key. A test can sign in as another user by writing a SessionUser JSON here and reloading. */
export const SESSION_KEY = "otd-session";

/** `undefined`: not read from storage yet; `null`: signed out. */
let current: SessionUser | null | undefined;
const listeners = new Set<() => void>();

function load(): SessionUser | null {
	try {
		const raw = sessionStorage.getItem(SESSION_KEY);
		if (raw === null) return DEFAULT_USER;
		return raw === "null" ? null : (JSON.parse(raw) as SessionUser);
	} catch {
		return DEFAULT_USER;
	}
}

function save(user: SessionUser | null) {
	current = user;
	try {
		sessionStorage.setItem(SESSION_KEY, JSON.stringify(user));
	} catch {
		// storage blocked: the session lives for this page only
	}
	for (const l of listeners) l();
}

function getSnapshot(): SessionUser | null {
	if (current === undefined) current = load();
	return current;
}

// The server and the first client render agree: the default user. A stored session shows after hydration.
const getServerSnapshot = (): SessionUser | null => DEFAULT_USER;

function subscribe(listener: () => void) {
	listeners.add(listener);
	return () => {
		listeners.delete(listener);
	};
}

/** The signed-in user, or `null` after sign-out. */
export function useSession(): SessionUser | null {
	return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}

export function signIn(user: SessionUser) {
	save(user);
}

export function signOut() {
	save(null);
}
