// User profile preferences are kept in browser storage.
import { useCallback, useEffect, useSyncExternalStore } from "react";

export interface Profile {
  name: string;
  email: string;
  organisation: string;
  role: string;
  preferredCountry: string; // country_id as string or "all"
  density: "comfortable" | "compact";
}

export const DEFAULT_PROFILE: Profile = {
  name: "Health Systems Analyst",
  email: "analyst@healthnexus.ai",
  organisation: "Regional Health Planning Unit",
  role: "Senior Health Systems Analyst",
  preferredCountry: "all",
  density: "comfortable",
};

const KEY = "healthnexus.profile";
let current: Profile = DEFAULT_PROFILE;
let loaded = false;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

function save(p: Profile) {
  current = p;
  try {
    window.localStorage.setItem(KEY, JSON.stringify(p));
  } catch {
    /* storage unavailable */
  }
  emit();
}

export function useProfile() {
  const profile = useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => current,
    () => DEFAULT_PROFILE,
  );
  useEffect(() => {
    if (loaded) return;
    loaded = true;
    try {
      const raw = window.localStorage.getItem(KEY);
      if (raw) {
        current = { ...DEFAULT_PROFILE, ...(JSON.parse(raw) as Partial<Profile>) };
        emit();
      }
    } catch {
      /* ignore */
    }
  }, []);
  const update = useCallback((p: Profile) => save(p), []);
  const reset = useCallback(() => save(DEFAULT_PROFILE), []);
  return { profile, update, reset };
}
