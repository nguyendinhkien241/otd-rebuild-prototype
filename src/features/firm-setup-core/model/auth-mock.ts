"use client";

import { useSyncExternalStore } from "react";

/** Fake sign-in rules of the demo (F6). Nothing here is stored for real; a reload resets it. */
export const DEMO_PASSWORD = "OtdDemo!2026";
export const DEMO_TOTP = "123456";
export const DEMO_BACKUP_CODES = [
	"BACKUP-0001",
	"BACKUP-0002",
	"BACKUP-0003",
	"BACKUP-0004",
	"BACKUP-0005",
	"BACKUP-0006",
	"BACKUP-0007",
	"BACKUP-0008",
];
export const DEMO_SETUP_KEY = "JBSWY3DPEHPK3PXP";
export const MAX_FAILED_SIGN_INS = 5;
const LOCK_MINUTES = 15;

interface AuthState {
	failed: Record<string, number>;
	lockedUntil: Record<string, number>;
	mfaEnrolled: string[];
	usedBackupCodes: string[];
}

let state: AuthState = {
	failed: {},
	lockedUntil: {},
	mfaEnrolled: ["usr-0001", "usr-0010"],
	usedBackupCodes: [],
};
const listeners = new Set<() => void>();

function set(next: Partial<AuthState>) {
	state = { ...state, ...next };
	for (const l of listeners) l();
}

function subscribe(l: () => void) {
	listeners.add(l);
	return () => {
		listeners.delete(l);
	};
}

const key = (email: string) => email.trim().toLowerCase();

function useAuthState(): AuthState {
	return useSyncExternalStore(
		subscribe,
		() => state,
		() => state,
	);
}

export function isLockedNow(email: string): boolean {
	return (state.lockedUntil[key(email)] ?? 0) > Date.now();
}

/** Counts a wrong password for the email; the fifth locks it for 15 minutes. Returns whether it is now locked. */
export function recordFailedSignIn(email: string): boolean {
	const k = key(email);
	const n = (state.failed[k] ?? 0) + 1;
	if (n >= MAX_FAILED_SIGN_INS) {
		set({
			failed: { ...state.failed, [k]: 0 },
			lockedUntil: {
				...state.lockedUntil,
				[k]: Date.now() + LOCK_MINUTES * 60_000,
			},
		});
		return true;
	}
	set({ failed: { ...state.failed, [k]: n } });
	return false;
}

export function clearFailedSignIns(email: string) {
	set({ failed: { ...state.failed, [key(email)]: 0 } });
}

/** "Unlock" of the users list. */
export function unlockAccount(email: string) {
	const k = key(email);
	const { [k]: _gone, ...rest } = state.lockedUntil;
	set({ lockedUntil: rest, failed: { ...state.failed, [k]: 0 } });
}

export function enrollMfa(userId: string) {
	if (!state.mfaEnrolled.includes(userId))
		set({ mfaEnrolled: [...state.mfaEnrolled, userId] });
}

/** "Reset MFA" of the users list: the user must enrol again at the next sign-in. */
export function resetMfa(userId: string) {
	set({ mfaEnrolled: state.mfaEnrolled.filter((id) => id !== userId) });
}

export function isMfaEnrolled(userId: string): boolean {
	return state.mfaEnrolled.includes(userId);
}

export function isBackupCodeUsed(code: string): boolean {
	return state.usedBackupCodes.includes(code);
}

export function consumeBackupCode(code: string) {
	set({ usedBackupCodes: [...state.usedBackupCodes, code] });
}

/** Locked state of every account, for the users list ("Unlock" is dimmed when the account is not locked). */
export function useLockedEmails(): Set<string> {
	const s = useAuthState();
	const now = Date.now();
	return new Set(
		Object.entries(s.lockedUntil)
			.filter(([, until]) => until > now)
			.map(([email]) => email),
	);
}

export function useMfaEnrolled(): string[] {
	return useAuthState().mfaEnrolled;
}
