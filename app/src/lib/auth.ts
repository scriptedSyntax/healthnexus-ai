import { useSyncExternalStore } from "react";

export const ACCESS_CREDENTIALS = {
  email: "analyst@healthnexus.ai",
  password: "HealthNexusAccess2026",
} as const;

const SESSION_KEY = "healthnexus.session";
const listeners = new Set<() => void>();

function getSnapshot() {
  if (typeof window === "undefined") return false;
  try {
    return window.localStorage.getItem(SESSION_KEY) === "active";
  } catch {
    return false;
  }
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  if (typeof window !== "undefined") window.addEventListener("storage", listener);
  return () => {
    listeners.delete(listener);
    if (typeof window !== "undefined") window.removeEventListener("storage", listener);
  };
}

function notify() {
  listeners.forEach((listener) => listener());
}

export function useAuth() {
  return useSyncExternalStore(subscribe, getSnapshot, () => false);
}

export function authenticate(email: string, password: string) {
  const validEmail = email.trim().toLowerCase() === ACCESS_CREDENTIALS.email;
  if (!validEmail || password !== ACCESS_CREDENTIALS.password) return false;

  try {
    window.localStorage.setItem(SESSION_KEY, "active");
  } catch {
    return false;
  }
  notify();
  return true;
}

export function signOut() {
  try {
    window.localStorage.removeItem(SESSION_KEY);
  } catch {
    // Continue to the sign-in page if browser storage is unavailable.
  }
  notify();
}
